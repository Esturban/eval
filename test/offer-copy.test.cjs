const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const files = [
  "content/services/_index.md",
  "content/services/ai-agent-implementation.md",
  "content/answers/ai-agent-implementation-cost.md",
  "layouts/partials/home-tools.html",
];

test("Build Queue copy does not carry retired terms", () => {
  const retired = [/75 percent/i, /locked (for|6)/i, /price lock/i, /ongoing tuning/i, /first ai agent implementation free/i];
  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), "utf8");
    for (const pattern of retired) {
      assert.doesNotMatch(text, pattern, `${file} matches ${pattern}`);
    }
  }
});

test("Agent Deployment page exists, carries no price, and is linked from Services and Live Audit", () => {
  const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
  const page = read("content/services/agent-deployment.md");
  assert.match(page, /20 to 30/);
  assert.match(page, /approves before anything goes out/);
  assert.doesNotMatch(page, /USD|CAD|\$\d/, "Agent Deployment publishes no price");
  assert.doesNotMatch(page, /next month is free|14 days/i, "seat guarantees belong to Build Queue only");
  assert.match(read("content/services/_index.md"), /\/services\/agent-deployment\//);
  assert.match(read("content/live-audit/_index.md"), /next_url = "\/services\/agent-deployment\/"/);
  assert.match(read("layouts/live-audit/list.html"), /\.Params\.next_url/);
});
