"""Encrypted SQLite store for sessions, records, scheduled jobs and id counters.

Privacy by design:
* Every row is scoped by business id (tenant isolation): no query can read
  another business's data.
* Customer data (name, phone, address, answers) is encrypted at rest with
  Fernet (AES-128-CBC + HMAC-SHA256). Without the key the database is noise.
* Phone numbers are never stored in plain text: lookups use a keyed hash
  (HMAC-SHA256) and the real number lives only inside encrypted blobs.
* Only parameterised SQL, so there is no SQL injection surface.
* Right to erasure / export per contact (India DPDP Act 2023 friendly) and
  automatic purge of idle sessions.

The key comes from AFLAME_DATA_KEY. If it is missing, a key file is created
next to the database (keep it out of git and back it up: lose the key and
the data is gone).
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import sqlite3
import threading
import uuid
from datetime import datetime, timedelta
from pathlib import Path

from cryptography.fernet import Fernet, InvalidToken

SCHEMA = """
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS sessions (
    biz        TEXT NOT NULL,
    phone_hash TEXT NOT NULL,
    data       BLOB NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (biz, phone_hash)
);
CREATE TABLE IF NOT EXISTS records (
    biz        TEXT NOT NULL,
    tbl        TEXT NOT NULL,
    rec_id     TEXT NOT NULL,
    phone_hash TEXT NOT NULL,
    data       BLOB NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (biz, tbl, rec_id)
);
CREATE INDEX IF NOT EXISTS idx_records_day   ON records (biz, created_at);
CREATE INDEX IF NOT EXISTS idx_records_phone ON records (biz, phone_hash);
CREATE TABLE IF NOT EXISTS jobs (
    id         TEXT PRIMARY KEY,
    biz        TEXT NOT NULL,
    phone_hash TEXT NOT NULL,
    phone      BLOB NOT NULL,
    state      TEXT NOT NULL,
    run_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_jobs_due ON jobs (run_at);
CREATE TABLE IF NOT EXISTS counters (
    biz    TEXT NOT NULL,
    prefix TEXT NOT NULL,
    value  INTEGER NOT NULL,
    PRIMARY KEY (biz, prefix)
);
"""


def _load_key(db_path: Path | None) -> bytes:
    env = os.getenv("AFLAME_DATA_KEY")
    if env:
        return env.encode()
    if db_path is None:  # in-memory (tests / CLI): throwaway key
        return Fernet.generate_key()
    key_file = db_path.with_suffix(".key")
    if not key_file.exists():
        key_file.parent.mkdir(parents=True, exist_ok=True)
        key_file.write_bytes(Fernet.generate_key())
        try:
            os.chmod(key_file, 0o600)
        except OSError:
            pass
    return key_file.read_bytes().strip()


class Store:
    def __init__(self, path: str | os.PathLike | None = None):
        self.path = Path(path) if path else None
        if self.path:
            self.path.parent.mkdir(parents=True, exist_ok=True)
        key = _load_key(self.path)
        self._fernet = Fernet(key)
        self._pepper = hashlib.sha256(b"aflame-phone-hash|" + base64.urlsafe_b64decode(key)).digest()
        self._lock = threading.RLock()
        self.db = sqlite3.connect(str(self.path) if self.path else ":memory:", check_same_thread=False,
                                  isolation_level=None)
        self.db.row_factory = sqlite3.Row
        if self.path:
            self.db.execute("PRAGMA journal_mode=WAL")
            self.db.execute("PRAGMA synchronous=NORMAL")
        self.db.executescript(SCHEMA)

    # ------------------------------------------------------------- crypto
    def _enc(self, obj) -> bytes:
        return self._fernet.encrypt(json.dumps(obj, ensure_ascii=False).encode())

    def _dec(self, blob: bytes):
        try:
            return json.loads(self._fernet.decrypt(blob))
        except InvalidToken as exc:
            raise RuntimeError("cannot decrypt data: wrong AFLAME_DATA_KEY?") from exc

    def phone_hash(self, phone: str) -> str:
        digits = "".join(ch for ch in str(phone) if ch.isdigit())
        return hmac.new(self._pepper, digits.encode(), hashlib.sha256).hexdigest()

    def _tx(self):
        """Serialised write transaction."""
        store = self

        class _Tx:
            def __enter__(self):
                store._lock.acquire()
                store.db.execute("BEGIN IMMEDIATE")
                return store.db

            def __exit__(self, exc_type, *_):
                store.db.execute("ROLLBACK" if exc_type else "COMMIT")
                store._lock.release()
        return _Tx()

    # ----------------------------------------------------------- sessions
    def get_session(self, biz: str, phone: str) -> dict | None:
        with self._lock:
            row = self.db.execute("SELECT data FROM sessions WHERE biz=? AND phone_hash=?",
                                  (biz, self.phone_hash(phone))).fetchone()
        return self._dec(row["data"]) if row else None

    def put_session(self, biz: str, phone: str, session: dict) -> None:
        with self._tx() as db:
            db.execute("INSERT INTO sessions (biz, phone_hash, data, updated_at) VALUES (?,?,?,?) "
                       "ON CONFLICT(biz, phone_hash) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at",
                       (biz, self.phone_hash(phone), self._enc(session), _now()))

    # ------------------------------------------------------------ records
    def add_record(self, biz: str, table: str, data: dict) -> dict:
        data = {**data, "id": str(data.get("id") or uuid.uuid4().hex[:8]).upper()}
        with self._tx() as db:
            db.execute("INSERT OR REPLACE INTO records (biz, tbl, rec_id, phone_hash, data, created_at) "
                       "VALUES (?,?,?,?,?,?)",
                       (biz, table, data["id"], self.phone_hash(data.get("phone", "")), self._enc(data),
                        data.get("created_at") or _now()))
        return data

    def find_record(self, biz: str, table: str, rec_id: str) -> dict | None:
        with self._lock:
            row = self.db.execute("SELECT data FROM records WHERE biz=? AND tbl=? AND rec_id=?",
                                  (biz, table, str(rec_id).upper())).fetchone()
        return self._dec(row["data"]) if row else None

    def update_record(self, biz: str, table: str, rec_id: str, fields: dict) -> dict | None:
        with self._tx() as db:
            row = db.execute("SELECT data FROM records WHERE biz=? AND tbl=? AND rec_id=?",
                             (biz, table, str(rec_id).upper())).fetchone()
            if not row:
                return None
            data = {**self._dec(row["data"]), **fields}
            db.execute("UPDATE records SET data=? WHERE biz=? AND tbl=? AND rec_id=?",
                       (self._enc(data), biz, table, str(rec_id).upper()))
        return data

    def records(self, biz: str, table: str) -> list[dict]:
        with self._lock:
            rows = self.db.execute("SELECT data FROM records WHERE biz=? AND tbl=? ORDER BY created_at",
                                   (biz, table)).fetchall()
        return [self._dec(r["data"]) for r in rows]

    def count_since(self, biz: str, since_iso: str) -> dict[str, int]:
        with self._lock:
            rows = self.db.execute("SELECT tbl, COUNT(*) AS n FROM records WHERE biz=? AND created_at>=? GROUP BY tbl",
                                   (biz, since_iso)).fetchall()
        return {r["tbl"]: r["n"] for r in rows}

    # --------------------------------------------------------------- jobs
    def add_job(self, job: dict) -> None:
        with self._tx() as db:
            db.execute("INSERT INTO jobs (id, biz, phone_hash, phone, state, run_at) VALUES (?,?,?,?,?,?)",
                       (uuid.uuid4().hex[:12], job["biz"], self.phone_hash(job["phone"]),
                        self._enc(job["phone"]), job["state"], job["run_at"]))

    def _job(self, row) -> dict:
        return {"id": row["id"], "biz": row["biz"], "phone": self._dec(row["phone"]),
                "state": row["state"], "run_at": row["run_at"]}

    def pop_due_jobs(self, now_iso: str) -> list[dict]:
        with self._tx() as db:
            rows = db.execute("SELECT * FROM jobs WHERE run_at<=? ORDER BY run_at", (now_iso,)).fetchall()
            if rows:
                db.executemany("DELETE FROM jobs WHERE id=?", [(r["id"],) for r in rows])
        return [self._job(r) for r in rows]

    def next_job(self) -> dict | None:
        with self._lock:
            row = self.db.execute("SELECT * FROM jobs ORDER BY run_at LIMIT 1").fetchone()
        return self._job(row) if row else None

    def jobs(self, biz: str | None = None) -> list[dict]:
        with self._lock:
            rows = self.db.execute("SELECT * FROM jobs" + (" WHERE biz=?" if biz else "") + " ORDER BY run_at",
                                   (biz,) if biz else ()).fetchall()
        return [self._job(r) for r in rows]

    # ---------------------------------------------------------------- ids
    def next_id(self, biz: str, prefix: str) -> str:
        with self._tx() as db:
            db.execute("INSERT INTO counters (biz, prefix, value) VALUES (?,?,101) "
                       "ON CONFLICT(biz, prefix) DO UPDATE SET value=value+1", (biz, prefix))
            value = db.execute("SELECT value FROM counters WHERE biz=? AND prefix=?", (biz, prefix)).fetchone()[0]
        return f"{prefix}{value}"

    # ------------------------------------------------------ privacy tools
    def export_contact(self, biz: str, phone: str) -> dict:
        h = self.phone_hash(phone)
        with self._lock:
            sess = self.db.execute("SELECT data FROM sessions WHERE biz=? AND phone_hash=?", (biz, h)).fetchone()
            recs = self.db.execute("SELECT tbl, data FROM records WHERE biz=? AND phone_hash=?", (biz, h)).fetchall()
        return {"session": self._dec(sess["data"]) if sess else None,
                "records": [{"table": r["tbl"], **self._dec(r["data"])} for r in recs]}

    def delete_contact(self, biz: str, phone: str) -> int:
        h = self.phone_hash(phone)
        with self._tx() as db:
            n = sum(db.execute(f"DELETE FROM {t} WHERE biz=? AND phone_hash=?", (biz, h)).rowcount
                    for t in ("sessions", "records", "jobs"))
        return n

    def purge_idle_sessions(self, days: int = 180) -> int:
        cutoff = (datetime.now() - timedelta(days=days)).isoformat(timespec="seconds")
        with self._tx() as db:
            return db.execute("DELETE FROM sessions WHERE updated_at<?", (cutoff,)).rowcount

    def close(self) -> None:
        self.db.close()


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")
