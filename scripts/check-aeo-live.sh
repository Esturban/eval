#!/usr/bin/env bash
# check-aeo-live.sh: live check of the AI-search foundations on the production site.
# Passes (exit 0) only when:
#   1. robots.txt gives "Allow: /" to each AI crawler below,
#   2. llms.txt answers 200,
#   3. the entry offer page carries Service, Offer and FAQPage JSON-LD that parses.
# Usage: scripts/check-aeo-live.sh [base-url]   (default https://www.evadvisory.ca)
set -euo pipefail

BASE="${1:-https://www.evadvisory.ca}"
OFFER_PATH="/services/ai-agent-implementation/"
CRAWLERS=(GPTBot OAI-SearchBot ChatGPT-User ClaudeBot PerplexityBot Google-Extended)

fail() { echo "check-aeo-live: FAIL $1" >&2; exit 1; }

robots="$(curl -fsS "$BASE/robots.txt")" || fail "robots.txt not reachable at $BASE"
for bot in "${CRAWLERS[@]}"; do
  printf '%s\n' "$robots" | tr -d '\r' | grep -A1 -x "User-agent: $bot" | grep -qx 'Allow: /' \
    || fail "robots.txt does not allow $bot"
done

code="$(curl -s -o /dev/null -w '%{http_code}' "$BASE/llms.txt")"
[ "$code" = 200 ] || fail "llms.txt returned $code"

curl -fsSL "$BASE$OFFER_PATH" | python3 -c '
import json, re, sys
html = sys.stdin.read()
blocks = re.findall(r"<script[^>]*application/ld\+json[^>]*>(.*?)</script>", html, re.S)
types = set()
for block in blocks:
    types.update(re.findall(r"\"@type\": ?\"(\w+)\"", json.dumps(json.loads(block))))
missing = {"Service", "Offer", "FAQPage"} - types
if missing:
    sys.exit("check-aeo-live: FAIL offer page schema missing " + ", ".join(sorted(missing)))
' || fail "offer page schema check"

echo "check-aeo-live: ok (${#CRAWLERS[@]} AI crawlers allowed, llms.txt 200, Service Offer FAQPage JSON-LD on $OFFER_PATH)"
