#!/usr/bin/env node
/**
 * Relatório do evento (raiz de composição). Rodado pelo workflow
 * `.github/workflows/event-report.yml` (sob demanda em Actions > Run workflow,
 * e a cada 30 min no dia do evento). O repositório é público, então o log e o
 * resumo da execução recebem só os totais do evento.
 * Relatório completo (comentários, nomes, notas por palestra): só no computador
 * de quem organiza, com REPORT_PRIVATE_FILE apontando para um arquivo novo fora
 * do repositório (ver deliver-report.js).
 * Ambiente: SYMPLA_TOKEN, SYMPLA_EVENT_ID_HASH, FIREBASE_SERVICE_ACCOUNT (todos obrigatórios).
 */
const path = require("node:path");
const { FIREBASE_CONFIG, CURRENT_EDITION } = require("../../../docs/js/data/firebase-config.js");
const { createServiceAccountAuth } = require("../lib/google-auth.js");
const { createFirestoreRestRepository } = require("../lib/firestore-rest.js");
const { createSymplaRepository } = require("../sympla-sync/sympla-repository.js");
const { buildStats } = require("../sympla-sync/reconcile.js");
const { buildEventReport } = require("./build-report.js");
const { resolvePrivateFile, deliverReport } = require("./deliver-report.js");
const { readSiteSchedule } = require("./site-schedule.js");

const REPO_ROOT = path.resolve(__dirname, "../../..");

async function main(env = process.env) {
  for (const name of ["SYMPLA_TOKEN", "SYMPLA_EVENT_ID_HASH", "FIREBASE_SERVICE_ACCOUNT"]) {
    if (!env[name]) throw new Error(`${name} ausente (configure os secrets do repositório)`);
  }
  const privateFile = resolvePrivateFile(env, { repoRoot: REPO_ROOT }); // antes de buscar dados: destino errado falha cedo
  const database = createFirestoreRestRepository({
    projectId: FIREBASE_CONFIG.projectId,
    auth: createServiceAccountAuth({ serviceAccount: JSON.parse(env.FIREBASE_SERVICE_ACCOUNT), scope: "https://www.googleapis.com/auth/datastore" }),
  });
  const sympla = createSymplaRepository({ token: env.SYMPLA_TOKEN, eventIdHash: env.SYMPLA_EVENT_ID_HASH });

  const [participants, checkins, talkFeedback, eventFeedback] = await Promise.all([
    sympla.listParticipants(),
    database.listDocuments("checkins"),
    database.listDocuments("talk-feedback"),
    database.listDocuments("event-feedback"),
  ]);
  const ofEdition = docs => docs.filter(doc => doc.edition === CURRENT_EDITION);
  const report = buildEventReport({
    stats: buildStats(participants, ["APPROVED"]),
    checkins: ofEdition(checkins),
    talkFeedback: ofEdition(talkFeedback),
    eventFeedback: ofEdition(eventFeedback),
    ...readSiteSchedule(),
  });
  deliverReport(report, { edition: CURRENT_EDITION, env, privateFile });
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exit(1); });

module.exports = { main };
