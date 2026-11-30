/**
 * O repositório é público: garante que log e resumo da execução saem só com os
 * totais e que o relatório completo só é gravado fora do repositório.
 *   node --test DevFestIA/tools/event-report/deliver-report.test.js
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buildEventReport } = require("./build-report.js");
const { resolvePrivateFile, deliverReport } = require("./deliver-report.js");

const PRIVATE_TEXTS = ["Comentário secreto da palestra", "Sugestão secreta da palestra", "Comentário secreto do evento", "Fulana Pública", "Beltrano Anônimo", "Palestrante Um", "Título da Palestra"];

const report = buildEventReport({
  stats: { total: 10, checkedIn: 4 },
  checkins: [{ entryKey: "a|ia" }],
  talkFeedback: [{ entryKey: "a|ia", rating: 2, highlight: PRIVATE_TEXTS[0], improve: PRIVATE_TEXTS[1], name: "Fulana Pública" }],
  eventFeedback: [{ rating: 5, nps: 10, aspects: { local: 4 }, highlight: PRIVATE_TEXTS[2], name: "Beltrano Anônimo" }],
  talks: new Map([["a|ia", { title: "Título da Palestra", track: "IA", time: "09:00", speakers: ["Palestrante Um"] }]]),
  form: { aspects: [{ id: "local", label: "Local" }] },
});

function sandbox(t) {
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "event-report-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const repoRoot = path.join(root, "repo");
  const outside = path.join(root, "privado");
  fs.mkdirSync(repoRoot);
  fs.mkdirSync(outside);
  return { repoRoot, outside, summaryFile: path.join(root, "summary.md") };
}

function deliver(options) {
  const lines = [];
  deliverReport(report, { edition: "2026", log: line => lines.push(line), ...options });
  return lines.join("\n");
}

test("log e resumo da execução trazem os totais e nada escrito pelo público, nome ou palestra", t => {
  const { summaryFile } = sandbox(t);
  const logged = deliver({ env: { GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: summaryFile } });
  const summary = fs.readFileSync(summaryFile, "utf8");
  [logged, summary].forEach(output => {
    assert.match(output, /Inscritos: \*\*10\*\*/);
    assert.match(output, /\| Local \| 1 \| 4\.00 \|/);
    assert.match(output, /Comentários recebidos: 2 em palestras e 1 sobre o evento/);
    PRIVATE_TEXTS.forEach(secret => assert.ok(!output.includes(secret), `vazou: ${secret}`));
  });
});

test("relatório completo vai só para o arquivo privado, legível apenas pelo dono", t => {
  const { repoRoot, outside } = sandbox(t);
  const env = { REPORT_PRIVATE_FILE: path.join(outside, "relatorio.md") };
  const privateFile = resolvePrivateFile(env, { repoRoot });
  const logged = deliver({ env, privateFile });
  const saved = fs.readFileSync(privateFile, "utf8");
  PRIVATE_TEXTS.forEach(secret => {
    assert.ok(saved.includes(secret), `faltou no arquivo: ${secret}`);
    assert.ok(!logged.includes(secret), `vazou no log: ${secret}`);
  });
  assert.equal(fs.statSync(privateFile).mode & 0o777, 0o600);
});

test("sem pedido, não há arquivo privado", t => {
  const { repoRoot } = sandbox(t);
  assert.equal(resolvePrivateFile({}, { repoRoot }), null);
});

test("recusa arquivo privado no Actions, dentro do repositório (inclusive por atalho) ou já existente", t => {
  const { repoRoot, outside } = sandbox(t);
  const ask = (file, env = {}) => () => resolvePrivateFile({ ...env, REPORT_PRIVATE_FILE: file }, { repoRoot });
  assert.throws(ask(path.join(outside, "r.md"), { GITHUB_ACTIONS: "true" }), /GitHub Actions/);
  assert.throws(ask(path.join(repoRoot, "r.md")), /fora do repositório/);
  const shortcut = path.join(outside, "atalho");
  fs.symlinkSync(repoRoot, shortcut);
  assert.throws(ask(path.join(shortcut, "r.md")), /fora do repositório/);
  const existing = path.join(outside, "velho.md");
  fs.writeFileSync(existing, "x");
  assert.throws(ask(existing), /já existe/);
});
