/**
 * Para onde o relatório do evento vai. O repositório é público: o log e o
 * resumo da execução recebem só os totais; o relatório completo (comentários,
 * nomes, notas por palestra) só vai para um arquivo local novo, fora do
 * repositório e legível apenas por quem o gerou. Ambiente, saída e arquivos
 * chegam por parâmetro.
 */
const fs = require("node:fs");
const path = require("node:path");
const { formatEventReport, formatPublicSummary } = require("./build-report.js");

const isInside = (parent, child) => {
  const relative = path.relative(parent, child);
  return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
};

/** Caminho real do arquivo privado pedido em REPORT_PRIVATE_FILE, `null` sem pedido; recusa destino que possa virar público. */
function resolvePrivateFile(env, { repoRoot, files = fs }) {
  if (!env.REPORT_PRIVATE_FILE) return null;
  if (env.GITHUB_ACTIONS) throw new Error("REPORT_PRIVATE_FILE não vale no GitHub Actions (repositório público): gere o relatório completo no seu computador");
  const requested = path.resolve(env.REPORT_PRIVATE_FILE);
  // realpath da pasta: um atalho que aponte para dentro do repositório também é recusado
  const target = path.join(files.realpathSync.native(path.dirname(requested)), path.basename(requested));
  if (isInside(files.realpathSync.native(repoRoot), target)) throw new Error("REPORT_PRIVATE_FILE precisa ficar fora do repositório, que é público");
  if (files.existsSync(target)) throw new Error(`REPORT_PRIVATE_FILE já existe, escolha outro nome: ${target}`);
  return target;
}

function deliverReport(report, { edition, env, privateFile = null, log = console.log, files = fs }) {
  const summary = formatPublicSummary(report, { edition });
  log(summary);
  if (env.GITHUB_STEP_SUMMARY) files.appendFileSync(env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  if (!privateFile) return;
  files.writeFileSync(privateFile, `${formatEventReport(report, { edition })}\n`, { mode: 0o600, flag: "wx" });
  log(`Relatório completo (privado) salvo em ${privateFile}`);
}

module.exports = { resolvePrivateFile, deliverReport };
