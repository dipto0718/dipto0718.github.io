"""Aflame-d-Blue brand mark: small, but every project carries it."""
import os

BRAND_NAME = "Aflame-d-Blue"
AUTHOR = "Diptanil Chakraborty"
BRAND_URL = os.getenv("AFLAME_URL", "https://dipto0718.github.io")

# Owner-facing messages (alerts, daily report) carry a one-line footer.
OWNER_FOOTER = f"\n\n⚡ {BRAND_NAME} · {BRAND_URL}"
# Optional customer-facing mark, sent once to a brand-new contact when a
# business enables "show_brand": true in its config.
CUSTOMER_MARK = f"⚡ Powered by {BRAND_NAME} · {BRAND_URL}"
