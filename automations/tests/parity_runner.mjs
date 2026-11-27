// Runs a scenario file with the JS engine and prints the transcript as JSON.
// Used by test_parity.py:  node parity_runner.mjs <scenario.json>
import { readFileSync } from "node:fs";

const { Engine, newSession, parseIso } = await import(new URL("../web/engine.js", import.meta.url).href);

const scenario = JSON.parse(readFileSync(process.argv[2], "utf-8"));
const out = [];
for (const sc of scenario) {
  const engine = new Engine(sc.flow);
  const session = newSession("919800000000", "Rahul");
  const transcript = [];
  for (const step of sc.steps) {
    const now = parseIso(step.now);
    let res;
    if (step.kind === "in") res = engine.handle(session, step.inbound, now);
    else if (step.kind === "start") res = engine.start(session, now, step.entry);
    else if (step.kind === "scheduled") res = engine.runScheduled(session, step.state, now);
    else if (step.kind === "owner") res = engine.ownerAction(step.command, step.record, session, now, step.args);
    transcript.push({ messages: res.messages, effects: res.effects, state: session.state,
      vars: JSON.parse(JSON.stringify(session.vars)) });
  }
  out.push(transcript);
}
process.stdout.write(JSON.stringify(out));
