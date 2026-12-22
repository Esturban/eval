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

const readFile = (f) => fs.readFileSync(path.join(root, f), "utf8");
const storeRows = (kind) =>
  readFile("data/store.toml")
    .split(/^(?=\[\[)/m)
    .filter((block) => block.startsWith(`[[${kind}]]`))
    .map((block) => Object.fromEntries([...block.matchAll(/^(\w+) = "?(.*?)"?$/gm)].map((m) => [m[1], m[2]])));

test("Every visible store button leads to a working next step", () => {
  const visible = storeRows("product").filter((p) => p.hidden !== "true");
  assert.ok(visible.length >= 8);
  for (const p of visible) {
    for (const url of [p.url, ...(p.button2 ? [p.url2] : [])]) {
      assert.match(url, /^https:\/\//, `${p.slug} has a dead button`);
    }
    assert.notEqual(p.status, "not built", `${p.slug} is not built but visible`);
    assert.doesNotMatch(`${p.eyebrow} ${p.button} ${p.button2}`, /\bbuy\b/i, `${p.slug} says buy with no checkout`);
  }
  assert.doesNotMatch(readFile("data/store.toml"), /buy\.stripe\.com\/test/);
});

test("No visible store question recommends a hidden product", () => {
  const hidden = storeRows("product").filter((p) => p.hidden === "true").map((p) => p.name);
  assert.ok(hidden.length > 0);
  for (const q of storeRows("question").filter((row) => row.hidden !== "true")) {
    for (const name of hidden) {
      assert.ok(!`${q.start_here} ${q.then}`.includes(name), `"${q.question}" recommends hidden ${name}`);
    }
  }
});

test("Free download forms use a relative action, so Netlify can register them", () => {
  for (const name of ["ai-workflow-readiness-scorecard", "five-checks-that-lie", "narrow-agent-fit-checklist"]) {
    const page = readFile(`content/get/${name}/index.md`);
    assert.match(page, new RegExp(`<form class="seat-form not-prose" name="${name}" method="POST" netlify data-netlify="true" action="\\.\\./${name}-thanks/">`));
    assert.ok(fs.existsSync(path.join(root, `content/get/${name}-thanks/index.md`)));
  }
});

test("Every scorecard result ends at the free Live Audit", () => {
  const { bands } = JSON.parse(readFile("data/revenue_signal_scorecard.json"));
  for (const band of bands.filter((b) => b.slug !== "trusted")) {
    assert.deepEqual([band.primaryCta.label, band.primaryCta.href], ["Book a free Live Audit", "/live-audit/"]);
  }
  for (const band of bands) {
    const ctas = [band.primaryCta, band.secondaryCta];
    assert.ok(ctas.some((cta) => cta.href === "/live-audit/"), `${band.slug} has no Live Audit button`);
    for (const cta of ctas) assert.doesNotMatch(cta.href, /^\/contact\b/, `${band.slug} sends buyers to /contact/`);
  }
  assert.doesNotMatch(readFile("data/revenue_signal_scorecard.json"), /Conversion Systems Audit|\bthe audit\b|focused audit/i);
});

test("The two lead paid offers each show a sample labelled as made-up data", () => {
  for (const file of ["layouts/store/list.html", "content/services/ai-agent-implementation.md"]) {
    assert.equal(readFile(file).match(/Sample, made-up data/g)?.length, 1, file);
  }
});
