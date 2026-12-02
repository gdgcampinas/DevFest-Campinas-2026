# DevFest Campinas 2026 — Project Context

## Continuidade cruzada de marca e campanha

O repositório guarda-chuva GDG Campinas mantém a identidade visual, materiais de comunicação e regras gerais de marca em `../../../../docs/Marca_e_Mascote_2026.md`, com arquivos em `../../../../Design/`. Os materiais comunitários do Sympla estão em `../../../../Design/gdg-sympla/`; são ativos de comunicação separados do site, e não há confirmação de publicação. Ao receber tarefa de marca, cards, camiseta ou redes sociais, consultar essa fonte e o handoff raiz (`../../../../handoff/HANDOFF_CURRENT.md`) antes de agir. Estratégia para Instagram/LinkedIn continua pendente.

Multi-page site for DevFest Campinas 2026 (GDG Campinas), built the same way as [EloTech 2026](https://github.com/gdgcampinas/EloTech-Agibank): static HTML/CSS/JS, no build step, no framework, deployed via GitHub Pages from `docs/`. The only shared data (check-in, ratings, registrations total) lives in Firebase (Spark plan, free) and is fed by a scheduled GitHub Actions job that reads Sympla; there is no server of ours.

## Stack (non-negotiable)

- Plain HTML/CSS/JS. Zero build, zero npm dependency (the Node tools in `DevFestIA/tools/` are dependency-free too: only `node:` built-ins). Fonts are self-hosted (Google Sans, OFL, `assets/fonts/`, `css/fonts.css`); no runtime calls to Google Fonts.
- GitHub Pages source: `docs/` folder on `main`.
- Nomes dos workflows no GitHub Actions (campo `name:`, com ícone pra achar rápido): ✅ Validar, 🚀 Publicar no main, 🎫 Sincronizar Sympla, 📊 Relatório do evento, 🧹 Limpar dados de teste. **Atenção:** o Promote escuta o nome exato do Validate (`workflow_run`), e roda com o arquivo do `main`; renomear o Validate exige, antes, ensinar o Promote o nome novo e promover, senão a publicação automática para.
- Working branch: `development`. CI (`.github/workflows/validate.yml`) runs `node --check` on every push/PR to `development`; if it passes, `.github/workflows/promote.yml` fast-forward-merges `development` into `main` automatically. Never commit directly to `main`.

## Diretiva de Código — Clean Code + Clean Architecture

Regra permanente pra qualquer código escrito neste repo, não só sugestão de estilo:

- **Zero duplicação.** Se uma lógica, markup ou regra está escrita 2x, está errado — vira função, componente ou parâmetro reusável antes de seguir. O repo já segue isso (`track-card.js`, `info-card.js`, `person-card.js` servem qualquer trilha/pessoa/card sem duplicar HTML por instância).
- **Modular, uma responsabilidade por arquivo, separado por feature.** Já é o padrão: `data/` (dado puro) → `components/` (template puro) → `features/` (dado+template+comportamento) → `pages/` (bootstrap por página). Novo comportamento entra na camada certa, não misturado.
- **Tudo data-driven / injetável via parâmetro, nunca hardcoded.** Cor, ícone, contagem de trilha, lista de páginas do nav (`SITE_PAGES` em `site-nav.js`), hosts do header (`EVENT.hosts`) — tudo vem de dado passado como parâmetro pra função de render, nunca fixo no HTML/CSS. Ver "zero CSS por trilha" abaixo, é o exemplo canônico.
- **Repository pattern pra qualquer fonte de dado** — banco, API, ou (como aqui) array estático em memória. `docs/js/data/repository.js` (`createRepository()`) é esse padrão aplicado: acesso sempre via `algumaCoisaRepository.getAll()`, nunca a `const` global direto, mesmo sem backend hoje — se um dia isso virar API real, só a implementação de `createRepository()` muda, nada que consome via `getAll()` precisa mudar. Estilo "DI-lite" (parecido com repository pattern + injeção de dependência do Android): a peça que consome não sabe nem precisa saber de onde o dado realmente vem.
- **Cada peça pode ter método próprio quando fizer sentido** — não forçar toda função a caber numa interface genérica só por uniformidade; `extraMethods` em `createRepository()` existe exatamente pra isso (ex.: `sponsorsRepository.getByTier()`).

## Pages

Eight pages, all zero-build HTML that share most of the same `<script>`
block (see `initShell()` below) and only differ in their last `<script>`
(`js/pages/*.js`) — a page with a lighter feature set (e.g. Ingressos)
also trims the shared block to what it actually uses, see the note below:

| Page | File | Bootstrap |
|---|---|---|
| Principal (home) | `index.html` | `js/pages/home.js` |
| Grade completa | `grade.html` | `js/pages/grade.js` |
| Palestrantes | `palestrantes.html` | `js/pages/palestrantes.js` |
| Ingressos | `ingressos.html` | `js/pages/ingressos.js` |
| Time | `time.html` | `js/pages/time.js` |
| Patrocínio | `patrocinio.html` | `js/pages/patrocinio.js` |
| Sorteio | `sorteio.html` | `js/pages/sorteio.js` |
| Código de conduta | `codigo-de-conduta.html` | `js/pages/cod.js` |

**Nota sobre o `<script>` block de uma página nova e enxuta:** `initShell()`
sempre chama `renderHeaderMeta()`, que usa `hourLabel`/`eventDateLabel` de
`features/agenda.js` — esse arquivo precisa carregar em toda página mesmo
que ela não renderize a agenda (Ingressos é o primeiro caso; só define
funções, não executa nada sozinho, então incluir sem `favorites.js`/
`track-card.js` é seguro contanto que a página não chame `talkCardOptions`).
`data/tickets.js` também é obrigatório em toda página: `injectEventSchema()`
(em `initShell()`) lê `ticketsRepository.getAll()` para o schema.org.

## File architecture (one responsibility per file, zero duplication)

```
docs/
  index.html, grade.html, palestrantes.html, ingressos.html, time.html,
  patrocinio.html, codigo-de-conduta.html   structure only, no logic (the 7 public pages)
  quiz.html                                 quiz "Monte sua trilha" (public, out of the menu), see "Quiz"
  checkin-display.html                      internal tool: QUADRO DA SALA (talk + live approved questions + QR), not a public page — see "Perguntas ao vivo, moderação e quadro da sala"
  moderacao.html                            internal tool (moderador de perguntas por sala), see "Perguntas ao vivo, moderação e quadro da sala"
  reset-teste.html                          internal tool (clears THIS browser's local test data), not a public page — see "Limpeza dos dados de teste"
  mural.html                                internal tool: MURAL DO TELÃO DE LED (rodízio de cenas autônomo, ninguém opera), not a public page, no /DEV/ version — see "Mural do telão de LED"
  DEV/index.html, DEV/grade.html, ... , DEV/dev-loader.js   DEV shortcut, see "PROD x DEV"
  PROD/index.html                           DEV-exit shortcut, see "PROD x DEV"
  css/fonts.css                              @font-face for the self-hosted Google Sans (loads first)
  css/tokens.css                             design tokens ONLY: brand palette, per-track colors, accent, fonts (loads first)
  css/styles.css                             all visual rules; consumes tokens, no literal brand color or font name
  css/checkin-display.css                    standalone "presentation mode" styles for checkin-display.html only
  css/mural.css                              standalone styles for mural.html (container units: --u = 1cqmin; layout by data-shape)
  assets/brand/                               logo oficial em SVG: gdg-icon.svg (4 cores), gdg-logo-dark.svg / gdg-logo-light.svg (horizontal, texto claro/escuro)
  assets/icons/, assets/img/highlights/       favicons e ícones do app (gerados do SVG), event photos
  js/
    data/                    static data — nothing here touches the DOM
      repository.js            createRepository() factory — see below
      persisted-set-repository.js  createPersistedSetRepository(): set of keys in an injected storage (localStorage)
      favorites.js              favoritesRepository + talkKey(slot, trackId)
      hero-galaxy.js            HERO_GALAXY (imagem, volta em segundos, opacidade, tamanho, posição) + heroGalaxyRepository
      icons.js                  ICONS (svg paths by name) + iconsRepository.get(); also the per-track icons (`TRACKS[].icon`)
      install-guides.js         INSTALL_GUIDES (passo a passo por plataforma) + installGuidesRepository.getByPlatform()
      firebase-config.js         FIREBASE_CONFIG (chave pública) + CURRENT_EDITION/KNOWN_EDITIONS
      firebase-client.js         type="module": inicializa o app, expõe window.firebaseClient (db, auth, ensureAnonymousUid)
      firestore-repository.js    type="module": createFirestoreRepository() genérica, expõe window.createFirestoreRepository
      checkin-repository.js      checkinRepository sobre createFirestoreRepository (coleção "checkins")
      feedback-repository.js     feedbackRepository sobre createFirestoreRepository (coleção "talk-feedback")
      event-feedback-repository.js  eventFeedbackRepository sobre createFirestoreRepository (coleção "event-feedback")
      public-lookup-repository.js   type="module": createPublicLookupRepository() (get por id conhecido, sem lista/login), expõe window.createPublicLookupRepository
      registrations-repository.js   registrationsRepository sobre ele (coleção "registrations", escrita só pelo job do Sympla)
      event-stats-repository.js     eventStatsRepository sobre ele (coleção "event-stats": total público de inscritos)
      email-hash.js                 DUAL (navegador + Node): normalizeEmail/sha256Hex/registrationKey; única fonte da chave "<edição>_<sha256 do e-mail>"
      verified-registrations.js     verifiedRegistrationsRepository (localStorage, só a chave, nunca o e-mail)
      my-feedback.js                myCheckinsRepository / myRatingsRepository (localStorage: o que ESTE navegador já fez de check-in e avaliação)
      event-feedback-form.js        EVENT_FEEDBACK_FORM (aspectos e pergunta 0-10 do feedback do evento) + eventFeedbackFormRepository
      starfield.js               STAR_LAYERS (posições geradas, box-shadow) + BG_CIRCUIT_SRC + starfieldRepository
      analytics.js              ANALYTICS config (provider, endpoint, notice); empty endpoint = off
      tickets.js                TICKET_TYPES (Grátis / com camiseta / VIP, mock values) + TICKETS_NOTE
      talk-formats.js           TALK_FORMATS (palestra/workshop/painel/bate-papo) + getById()
      talk-highlights.js        TALK_HIGHLIGHTS (Coding Jam: chip, frase, pódio, etapas, regras, `questions`) + forTalk()/allowsQuestions(); ver "Destaque de sessão"
      talk-contest.js           TALK_CONTEST (config do concurso da sessão: limites, intervalos de leitura) + talkContestConfigRepository
      contest-projects-repository.js, contest-votes-repository.js, contest-results-repository.js   Firestore (coleções contest-*), mesmo padrão de feedback-repository.js
      mock-links.js             MOCK_LINKEDIN_URL / MOCK_FACEBOOK_URL / MOCK_SPONSOR_URL (one place for all mock links)
      mock-photo.js             mockPhoto(id): hand-picked stock portraits (pravatar.cc) by number
      mock-logo.js              mockLogo({name, shape, color}): fictional company logo as inline SVG
      mock-speakers.js          40 mock speakers (id, name, cargo, photo, LinkedIn) + getById (loads before schedule)
      mock-talks.js             36 mock talks (9 per track, by position) linked to speakers by speakerIds
      schedule-builder.js        talkWindows/buildSchedule/catalogTalks (loads before schedule)
      schedule.js               PROD: EVENT, TRACKS, DAY_PLAN → SCHEDULE (mock until reveal)
      i18n/languages.js, i18n/en.js  idiomas (I18N_LANGUAGES) e dicionário em inglês, ver "Internacionalização"
      schedule.dev.js            DEV schedule (real, gitignored, local only)
      placeholder.js             placeholder image generator (mock logos)
      sponsors.js                sponsors/partners by tier
      partner-communities.js     partner community logos
      highlights.js               "highlights" photo grid data
      video.js                    recap video embed data
      stats.js                    last-edition stats (home)
      about.js                    "about the event" copy
      team.js, team-intro.js   organizers (Time page)
      cod.js                      code of conduct text (intro + 4 rules with icon/color, contact block)
      raffle-pool.js             regras PURAS da roleta (dual, testado em Node): nome da fatia, chegadas, amostra da roda, montagem do giro, nomes repetidos
      raffle-session.js          código do QR que muda a cada minuto (dual): geração, virada atual/anterior, link do QR
      raffle-rounds.js           rodadas do sorteio (dual): id do documento por rodada, filtro da rodada atual
      raffle-sound.js            toca o tique e a fanfarra (Web Audio, AudioContext injetado)
      confetti-engine.js         física do papel picado (dual, puro)  |  confetti.js: canvas, relógio e quadros injetáveis
      raffle-signup.js, raffle-draw.js   cadastro público e roleta/telão do moderador
      (data/) raffle-config.js (interruptor do ingresso, palavra do reset), raffle-confetti.js, raffle-sound.js, raffle-rules.js, my-raffle.js
      contact.js                   CONTACT (e-mail, Meetup, Instagram, LinkedIn, Linktree) — única fonte, reusada por footer.js e cod.js
      footer.js                   footer columns
      testimonials.js             testimonial quotes
      patrocinio.js                Patrocínio page copy/benefits
    components/              reusable templates, one responsibility each
      modal.js                   createModal(id): the only modal markup and close behavior (X, backdrop, Esc)
      talk-feedback.js          talkFeedbackMarkup(state): check-in/avaliação (fases checkin/waiting/rate/done)
      rating-inputs.js         starRatingMarkup / npsScaleMarkup: estrelas 1-5 e escala 0-10, reusados pelos dois feedbacks
      event-feedback.js        eventFeedbackMarkup({phase, form}): avaliação do evento (fases closed/rate/done: nota geral, aspectos, 0-10, textos)
      my-talks.js              myTalksMarkup: tela "Minhas palestras" (lista + progresso + bloco do evento)
      feedback-nudge.js        feedbackNudgeMarkup: barra fixa "avalie"
      share-card.js             shareCardModalMarkup(): conteúdo do modal do cartão pessoal "Eu vou!" (nome + canvas + ações)
      registration-gate.js      registrationGateMarkup({phase}): "confirme sua inscrição" (e-mail do Sympla)
      registration-counter.js   registrationCounterMarkup({count}): "N pessoas já garantiram a vaga"
      construction-notice.js     constructionNoticeMarkup(message): "será revelado em breve" card, reused by every mock section
      install-guide.js           installGuideMarkup(guide): body of the "how to install" modal
      avatar.js                 photo or initials — automatic fallback
      hero-galaxy.js             heroGalaxyMarkup(config): camada decorativa (logo girando), valores como variáveis CSS
      icon.js                    iconMarkup(name) — only svg template
      calendar-links.js          "Adicionar ao calendário" buttons of the talk modal
      agenda-actions.js          Minha agenda action bar markup (export, WhatsApp, copy link)
      speaker-link.js            speakerAnchorId/speakerProfileHref: how a speaker links to palestrantes.html#speaker-<id>
      favorite-button.js         favoriteButtonMarkup() — star, used in card/hero/modal
      talk-highlight.js          chip, corpo do card (frase, pódio, aviso) e seções do modal (etapas, pódio, regras) do destaque de sessão
      talk-meta.js               talkTagsMarkup/talkAvatarsMarkup/talkLinksMarkup + talkWhoList() (format+tags, avatars, LinkedIn; palestrantes ou o `host` do destaque)
      site-nav.js                nav links shared by every page
      track-card.js               talk card (agenda + hero) + detail modal; options come from talkCardOptions() (agenda.js)
      info-card.js                 generic "before you come" card
      sponsor-card.js               sponsor/community item (logo box + name + optional description)
      person-card.js                 person card (team/speakers); clickable when the person has `bio`
      person-detail.js               modal content "Descubra mais sobre" (photo, name, role, bio, LinkedIn)
      raffle-arrivals.js             contador ao vivo + faixa "acabaram de entrar" do sorteio (modo telão)
      mural-chrome.js                rodapé do mural (marca, aviso de sem internet, relógio) e painel de diagnóstico (?diag=1)
      mural-scenes/                  um desenhador por tipo de cena do mural, fábricas com tudo injetado: mural-now-next-scene, -spotlight-, -selfie-, -art-, -photos-, -sponsors-, -qr-, -registered-,
                                     -tips-, -phoenix-, -podium-, -event-phase-, -reserve-scene.js + mural-scene-kit.js (cabeçalho e horário que todas reusam)
    features/                data + template + behavior, one section each
      agenda.js, track-filter.js, a11y.js, pwa.js, install-platform.js, starfield.js, talk-feedback.js, event-feedback.js, my-talks.js, feedback-nudge.js, feedback-flow.js, hero-galaxy.js, share-card.js, registration-gate.js, registration-counter.js, reveal-gate.js, checkin-display.js, analytics.js, calendar.js, talk-index.js, calendar-actions.js, agenda-share.js, live-status.js, talk-modal.js, favorites.js, favorites-filter.js, speakers.js,
      featured-speakers.js, sponsors.js, partner-communities.js,
      team.js, cod.js, seo.js, stats.js, about.js, highlights.js,
      video.js, realizacao.js, tickets.js, footer.js,
      tracks-overview.js, testimonials.js, ticker.js, patrocinio.js
      mural (ver "Mural do telão de LED"; álbuns: album-photo-url.js, album-models.js, new-items-detector.js): scheduler.js (defaultSchedule/scheduleEvery/withTimeout), backoff.js, publish-detector.js (também usado por board-contest.js),
        mural.js (motor), mural-playlist.js, mural-health.js, mural-network.js, mural-version.js, mural-live.js, mural-live-sources.js, mural-live-bindings.js,
        mural-stage.js, mural-now-next.js, mural-photo-pool.js, count-up.js, kiosk.js, image-preload.js, qr-renderer.js
    pages/                   one bootstrap per page (see table above)
      home.js, grade.js, palestrantes.js, ingressos.js, time.js, patrocinio.js, cod.js, checkin-display.js, mural.js
    app.js                   initShell(): header, ticker, nav, footer, SEO,
                              ?demo=/?lineup= overrides — shared by every page

DevFestIA/                  ← AI continuity and dev tooling, not part of the site
  CLAUDE.md, AGENTS.md, NEW_CHAT_PROMPT.md
  project-docs/PROJECT_CONTEXT.md, project-docs/Continuidade.md
  handoff/HANDOFF_CURRENT.md
  firebase/firestore.rules  security rules, paste manually into the Firebase console — see "Firebase (Firestore)"
  tools/                     check-meta.js (CI), check-install.js (CI), check-lineup.js, check-calendar.js, e2e-offline.js, e2e-kill-switch.js
    mural/                     testes puros do mural (playlist, health, network/live/version, stage, scenes-logic, bindings); JÁ ESTÃO no `validate.yml` (passo "Test the pure logic", desde 2026-10-08). Os de tela (tools/dom/mural-*.dom.test.js) estão no CI
    purge-test-data/           limpeza dos dados de teste no Firestore (plano com as travas, caso de uso, raiz de composição) + testes (CI)
    lib/                       google-auth.js (JWT de conta de serviço), firestore-rest.js (repository do Firestore via REST), zero npm
    sympla-sync/               sync Sympla -> Firestore (repository do Sympla, reconcile puro, caso de uso, raiz de composição) + testes (CI)
    event-report/              relatório pós-evento (inscritos, presença, check-in e notas) + teste (CI)
  design/                    og-image.html, app-icon.html (sources of generated images) + build-brand-assets.sh (regera favicon, ícones do app e og-image a partir do SVG)

.github/workflows/
  validate.yml               CI: node --check on every .js, every push/PR
  promote.yml                CI: auto fast-forward development → main
  sync-sympla.yml            a cada 10 min: Sympla -> Firestore (só roda no main; sem secrets só avisa)
  event-report.yml           sob demanda: relatório pós-evento no resumo da execução
  purge-test-data.yml        sob demanda: apaga os dados de teste do feedback (simulação por padrão)
```

## Check-in e avaliação de palestra (fase 5.2; o formulário evoluiu na sessão 6, ver "Feedback v2")

Dentro do modal de detalhe (mesmo em Home/Grade/Palestrantes), abaixo do
resto do conteúdo: `components/talk-feedback.js` (`talkFeedbackMarkup`)
desenha 5 fases — `loading`, `checkin`, `waiting`, `rate`, `done` —
`features/talk-feedback.js` (`initTalkFeedback`) decide qual mostrar.

- **Check-in por QR (ou link manual de honra):** cada palestra já tem um
  código curto (`talkShareCode`, `features/talk-index.js`, o mesmo usado
  em `?agenda=` da Grade). Um QR na sala aponta pra
  `grade.html?checkin=<código>`; ao carregar, o check-in é gravado
  sozinho. Sem câmera à mão, o botão dentro do modal faz o mesmo (honra).
  Geração do QR pra exibir na sala: `checkin-display.html?trilha=<id>`
  (ferramenta interna — fora de `SITE_PAGES`, sitemap e `check-meta.js`
  via `INTERNAL_PAGES`, `noindex` na meta tag, não linkada de lugar
  nenhum). `features/checkin-display.js` (`initCheckinDisplay`) reusa
  `resolveEventState()` (live-status.js, mesmo cálculo do "AO VIVO") pra
  achar a palestra ao vivo daquela trilha, gera o QR com a lib
  `qrcodejs` (CDN, `window.QRCode`, script clássico, sem módulo) e
  atualiza sozinho a cada 5 s, sem piscar quando a palestra não mudou
  (guarda o último código gerado). CSS isolado (`css/checkin-display.css`,
  "modo apresentação": tela cheia, fonte grande, cor da trilha), sem
  header/nav/footer — página própria, não usa `initShell()`. Sem
  `?trilha=` (ou id inválido) mostra a lista de trilhas em vez de
  quebrar.
- **Confirmação antes do check-in é inline, não `confirm()` nativo:** o
  navegador mostra o próprio diálogo do sistema (feio, sem estilo, com o
  domínio do site escrito nele) — trocado por uma fase própria
  (`"checkin-confirm"` em `talkFeedbackMarkup`) dentro do mesmo cartão,
  com o título da palestra e os botões "Confirmar"/"Cancelar" no visual
  do site. Só no botão manual — o check-in por `?checkin=` (QR) não
  confirma, escanear já é a ação deliberada. O bloco de check-in/avaliar
  tem destaque visual próprio (cartão com borda e fundo na cor de destaque),
  não é mais um detalhe discreto no rodapé do modal.
- **Avaliar só libera depois que a palestra terminou** (`slot.end` já
  passou, mesmo relógio simulado de `?demo=` que o resto do site usa) **e**
  a pessoa fez check-in nela — as duas condições, não uma OU outra.
- **Anônimo x nome (atualizado na sessão 6):** o uid do Firebase segue anônimo, e um nome digitado à
  mão não impede sabotagem (qualquer um inventa um): quem impede é o check-in (prova de presença), e
  desde a sessão 6 as regras do Firestore também o exigem. O nome, porém, agora é **obrigatório**
  no formulário (decisão do Renato), mesmo sem ser verificado.
- **Cuidado de ordem de execução (crítico):** `window.firebaseClient`/
  `checkinRepository`/`feedbackRepository` só existem depois que os
  módulos do SDK rodam — sempre DEPOIS de qualquer script clássico,
  mesmo que apareça antes no HTML (ver "Firebase (Firestore)" acima).
  `initTalkFeedback()` nunca toca nesses globais no próprio corpo (que
  roda no bootstrap síncrono da página); só dentro de handlers de
  clique/submit e do handler de `?checkin=` (agendado pra depois de
  `DOMContentLoaded`). Testado ponta a ponta contra o projeto real:
  abrir palestra → check-in → formulário libera após o horário →
  enviar → estado "avaliado" persiste ao reabrir.

## Limpeza dos dados de teste (antes do evento)

Duas ferramentas, uma pra cada lado, sem tocar no que é dado real:
- **Banco** (`.github/workflows/purge-test-data.yml`, Actions > Run workflow): apaga os
  documentos da edição atual em `checkins`, `talk-feedback` e `event-feedback`. As travas
  vivem num lugar só, `DevFestIA/tools/purge-test-data/purge-plan.js` (puro, com testes no
  CI): (1) lista FIXA de coleções, nunca `registrations`/`event-stats`/`sync-state`, sem
  parâmetro pra outra; (2) recusa a partir do início do evento (28/11 08:00 de Brasília,
  lido da própria grade do site, sem forçar); (3) modo teste ligado por padrão (só conta),
  e pra apagar precisa desligar o modo teste E digitar `APAGAR`. O resumo da execução mostra
  encontrados e apagados por coleção. Documentos de outra edição nunca são tocados.
- **Navegador** (`docs/reset-teste.html`, ferramenta interna, noindex, fora do nav/sitemap
  e de `check-meta.js` via `INTERNAL_PAGES`): botão que limpa NESTE navegador as chaves
  `devfest-campinas-2026:*` (check-ins, avaliações, nome, favoritos), o usuário anônimo do
  Firebase (IndexedDB), caches e service worker. `resetLocalData` recebe todas as APIs por
  parâmetro (`features/local-reset.js`). Só mexe em quem abre a página.
- Ordem no dia anterior: workflow em modo teste, conferir os números, rodar de verdade com
  `APAGAR`, depois abrir `reset-teste.html` nos aparelhos usados nos testes.

## Feedback v2 (sessão 6): Minhas palestras, aviso e avaliação do evento

- **Estado local-first:** `data/my-feedback.js` guarda neste navegador os check-ins
  e as avaliações (chaves de palestra e `event-end`). O uid anônimo do Firebase
  também é por navegador, então é equivalente ao que existe no Firestore e a tela
  não gasta leitura (plano grátis: 50 mil leituras por dia). O Firestore só recebe
  escrita. Check-in que falha por rede NÃO vira "feito" (só `permission-denied` conta
  como "já existia"); envio que falha mantém o formulário e mostra o aviso.
- **Minhas palestras** (`features/my-talks.js`): lista as palestras com check-in,
  cada uma com o mesmo bloco de feedback do modal (`feedback.render`), progresso
  "N de M avaliadas" e a avaliação do evento no fim. Abre por `?avaliar=1`
  (link pro e-mail do Sympla e QR do encerramento), pelo botão "Avaliar" do
  cabeçalho (aparece quando o evento começa) e pelo aviso.
- **Aviso "avalie"** (`features/feedback-nudge.js`): a cada 20 s, se há palestra
  terminada com check-in e sem avaliação (ou evento terminado sem avaliação), mostra
  uma barra fixa; "✕" esconde por 15 min; some com um modal aberto.
- **Composição** (`features/feedback-flow.js`, `initFeedbackFlow`): liga tudo numa
  chamada só, em Home, Grade e Palestrantes (antes a fiação se repetia). Em PROD
  (line-up mock, `reveal` falso) só o feedback do evento fica ativo.
- **Avaliação do evento v2** (`data/event-feedback-form.js` é a fonte das perguntas):
  nota geral (obrigatória), 6 aspectos (organização, local e estrutura, alimentação,
  conteúdo, networking, comunicação, 1-5 cada, opcionais), "recomendaria?" de 0 a 10,
  nome, "o que mais gostou", "o que melhorar". Aparece no hero "Encerrado" da Home e
  em Minhas palestras. `render` é síncrono (fase por estado local), então não trava.
- **Por palestra:** nota 1-5 e **nome (obrigatórios)**; "o que mais gostou" e "o que melhorar"
  opcionais. **Evento:** nota geral, **os 6 aspectos, a nota 0-10 e o nome obrigatórios**; textos
  opcionais. O nome é digitado (não verificado), lembrado em `myNameRepository` e preenche os
  outros formulários abertos (`rememberName`). Isso substitui a decisão antiga de feedback
  "totalmente anônimo": o uid segue anônimo, mas cada avaliação leva um nome.
- **Estrelas** (`components/rating-inputs.js` + `.feedback-star` em styles.css): já vêm com 5
  cheias (`defaultValue`), clicar numa anterior esvazia as seguintes (preenchimento até a
  marcada por CSS `:has()`), com prévia no hover.
- **QR de avaliação na sala** (`features/checkin-display.js`, `resolveRoomPanels` pura): a tela
  da sala mostra "Check-in nesta palestra" (palestra atual), "Avalie esta palestra" (a última
  terminada, fica até a próxima terminar; vira "Avalie a palestra anterior" com outra em
  andamento) e, depois do fim, "Avalie o evento". O QR de avaliação abre
  `grade.html?avaliar=<código>`: registra a presença (escanear na sala vale como check-in) e
  abre o formulário daquela palestra destacado (`?avaliar=1` abre a lista inteira).
- **Regras** (`DevFestIA/firebase/firestore.rules`, colar à mão): a avaliação de
  palestra só é aceita se existir o check-in do mesmo id (`exists()`), todo `create`
  aceita só os campos conhecidos (`hasOnly`) e o evento valida aspectos (ids
  espelham `event-feedback-form.js`) e 0-10. Não dá pra exigir "depois do fim da
  palestra" nas regras (o horário não está no banco), isso segue só na tela.
- **Relatório** (`DevFestIA/tools/event-report`, workflow `event-report.yml`, sob
  demanda; o agendamento de 28/11 saiu em 2026-12-02): lê a grade do próprio site
  (`site-schedule.js` carrega os arquivos do navegador num contexto isolado, sem copiar
  a grade nem `talkKey`). **O repositório é público** (desde 2026-11-30, `deliver-report.js`):
  log e resumo da execução saem só com totais (inscritos, presença, check-ins, nota média
  geral, aspectos, indicação 0-10 e QUANTIDADE de comentários). O relatório completo (por
  palestra e por palestrante, comentários e nomes) só é gerado no computador de quem
  organiza, com `REPORT_PRIVATE_FILE=<arquivo novo fora do repositório>` e as mesmas três
  variáveis do job; é recusado no Actions, dentro do repositório ou sobre arquivo que já
  existe, e o arquivo nasce legível só pelo dono. Nunca publicar o completo como artefato
  do Actions (em repositório público ele também é baixável). Nota média pública NUNCA entra
  no site (decisão definitiva do Renato, 2026-10-06).

## Avaliação do evento (fase 5.3; formulário atual na seção "Feedback v2")

Dentro do hero "Encerrado" da home (`renderHeroAfter()` em
`features/live-status.js`, só aparece depois que o último horário do
`SCHEDULE` já passou — real ou simulado por `?demo=`): `components/event-feedback.js`
(`eventFeedbackMarkup`) desenha 3 fases — `loading`, `rate`, `done` —
`features/event-feedback.js` (`initEventFeedback`) decide qual mostrar.
Mesmo padrão de `talk-feedback.js` (nota 1-5 + nome/comentário
opcionais, sobre `window.eventFeedbackRepository`), mas **sem** a fase
de check-in: aqui não tem gate de presença, é avaliação do evento
inteiro, uma vez por pessoa por edição (`EVENT_FEEDBACK_KEY`, chave
fixa, não por palestra). Atributos com prefixo `data-event-feedback-*`
(nunca `data-feedback-*`) pra o listener delegado nunca disputar
clique/submit com o de `talk-feedback.js`, mesmo os dois ligados no
mesmo `document.body` (ver `initHome()` em `pages/home.js`).
`live-status.js` não sabe nada de Firebase: `createLiveStatus()` recebe
um `onEventEnd(containerEl)` opcional e só chama, a página (`home.js`)
é quem injeta `eventFeedback.render`. Regra de segurança e coleção
(`event-feedback`) e o repository (`data/event-feedback-repository.js`)
já existiam desde a fundação do Firebase (sessão 5); só faltava a UI.

## Destaque de sessão: Coding Jam na grade (sessão 11, 2026-10-06)

Uma palestra da grade pode ganhar `highlight: "<id>"` (ex.: em `mock-talks.js`, 6º parâmetro de `talk()`) e passa a ter um card e um modal próprios,
**sem deixar de ser uma palestra normal**: trilha, slot, favorito (estrela, Minha agenda, `?agenda=`), calendário (.ics e Google), "acontecendo
agora" (tag AGORA e barra), filtro por trilha, check-in por QR, avaliação (nota 1 a 5) e relatório do evento funcionam sozinhos, pela mesma chave
`<início>|<trilha>`. Tudo que muda vem do dado, em `data/talk-highlights.js` (repository: `forTalk(data)`, `allowsQuestions(data)`), sem CSS ou JS por id:
`label`/`icon`/`color` (chip e cor, via `--highlight-color` inline), `ribbon` (faixa do topo, "Mão na massa"), `tagline`, `note`/`noteIcon`, `tools` (ferramentas recomendadas: "Recomendamos usar Antigravity, Antigravity IDE ou Gemini.", no card e no modal), `host` (quem conduz quando não há palestrante), `podium`
(1º, 2º, 3º com `prize` opcional, aparece no card e no modal quando preenchido), `steps`, `rules` e `questions: false`.
- **Coding Jam:** `format: "workshop"` (conta como o workshop obrigatório do e-mail de patrocínio dos organizadores; confirmar com o programa) mais
  `highlight: "codejam"`. Título "GDG Campinas Coding Jam", frase "Monte seu projeto, apresente e dispute o pódio". Hoje é MOCK em `mock-talks.js`
  (trilha IA, 10:30 (3º slot da manhã), Sala Observatório, 1 slot de 40 min, tags antigravity e gemini, "com Antigravity e Gemini" na descrição); decisão do Renato em 2026-10-07: será SEMPRE na trilha de IA, no 3º slot da manhã (10:30 com a grade de 2026-10-16). Prêmios ainda não definidos.
- **Perguntas ao vivo desligadas** (decisão do Renato: as perguntas do Jam são ao vivo, no microfone): o modal não cria o bloco de perguntas
  (`talkDetailMarkup`); `resolveRoomBoard({ allowsQuestions })` devolve `questionsPhase: null` e o quadro da sala não monta a coluna de perguntas
  (mas MANTÉM o QR de check-in, que vai liberar o voto); a moderação mostra "perguntas desativadas nesta sessão" e volta a moderar quando a sala
  passa pra outra palestra. A trava é só de tela: as regras do Firestore não mudaram.
- **Sem palestrante:** `talkWhoList(data)` devolve os palestrantes ou, se não houver, o `host` do destaque (GDG Campinas, com o ícone do GDG). Fica fora de
  `speakerList()` de propósito (quem conduz não vira palestrante da galeria nem do calendário). Corrigiu um "undefined" que aparecia no card sem
  palestrante e o "Agora:" vazio da faixa fixa. O .ics ganha a linha "Coding Jam: <frase>".
- **`reveal` falso** (line-up escondido, PROD): o card volta ao genérico, o destaque não vaza. Em PROD a Grade continua com o aviso único.
- **Duração por dado:** o card não fixa "40 min" (vem do slot). O campo `slots` (1 ou 2 slots da mesma trilha) está só documentado em `talk-highlights.js`:
  ainda NÃO implementado. Pra 2 slots mudam a grade (ocupar 2 linhas), o cálculo do fim e a janela de horário das regras do Firestore
  (`talkDurationMinutes()` assume 40 min por palestra: check-in, voto e avaliação usam essa janela).
- **Concurso da sessão (Etapas B e C, implementado em 2026-10-06; precisa das regras publicadas):** só em palestra cujo destaque tem `contest: true`.
  Quem tem check-in na sessão cadastra o PRÓPRIO projeto (nome da pessoa e do projeto, um por check-in, sem edição: erro de digitação = o moderador apaga
  e a pessoa cadastra de novo), a turma vota (**um voto por check-in**, nunca no próprio projeto) e o moderador publica o pódio. Tudo SÓ durante a sessão
  (a mesma trava de horário das perguntas, `enforceWindow`/`windowEnforced()`: um interruptor só, sem espelho novo). O envio dos projetos em si é no Google
  (codingjam.dev); aqui só entram nome da pessoa e do projeto, pra votar.
  - **Coleções (regras em `firestore.rules`, bloco "Concurso da sessão"):** `contest-projects` (id `<uid>_<talkKey>`; lista só quem tem check-in naquela sessão e o
    moderador; só o moderador apaga), `contest-votes` (id IGUAL ao do check-in, então um voto por check-in é garantido pelo banco; só o moderador lista, a plateia nunca
    vê o placar; exige projeto da mesma sessão e `projectId != docId`, ou seja, não vota no próprio) e `contest-results/<talkKey>` (o pódio, gravado só pelo moderador,
    lido por qualquer autenticado, ninguém lista). 16 casos no emulador em `tools/questions/contest-rules.test.js` (entra no `run-rules-tests.sh`).
    **O Renato precisa colar as regras de novo no console** (`pbcopy < DevFestIA/firebase/firestore.rules`) pra isso funcionar de verdade.
  - **Plateia (no modal, `features/talk-contest.js` + `components/talk-contest.js`):** fases locked (sem check-in), waiting, open (formulário com o nome já preenchido, lista de
    projetos, Votar, "Seu projeto", "Votado"), closed (pódio se publicado). **Leitura barata:** a lista de projetos é lida UMA vez ao abrir e no botão "Atualizar" (intervalo mínimo
    `refreshMinMs`), nunca sozinha; depois do fim lê só o pódio (1 documento). Reusa o item de lista e o CSS das perguntas (`questionItemMarkup` ganhou `voteAttribute` e `locked`),
    `features/modal-block.js` (helpers compartilhados com as perguntas: bloco na tela, digitando, refazer check-in) e os repositories fakes dos testes das perguntas.
  - **Moderador (`features/contest-moderation.js`, ligado pela moderação de perguntas quando a palestra da sala não tem perguntas e tem concurso):** projetos com a contagem de
    votos (`features/contest-ranking.js`, puro), Apagar (dois toques, sem `confirm()`), Atualizar e **Publicar pódio** (os mais votados, só quem tem voto; pode republicar).
    Relê a cada `moderatorRefreshMs`. O placar só existe nessa tela.
  - **Pódio visível:** no modal (fase closed) e nos cards da grade (`features/contest-results.js`: lê `contest-results` só depois do fim da sessão, 1 leitura a cada `resultsPollMs`
    até aparecer; depois não lê mais). No quadro da sala (`features/board-contest.js` + `boardContestMarkup`, no lugar da coluna de perguntas): lugares vazios até o resultado sair e
    **papel picado** (o do sorteio) quando o pódio aparece AO VIVO; quadro recarregado com o pódio já publicado não dispara. `createConfetti` agora estiliza o próprio canvas
    (inline), então funciona no quadro (que não carrega `styles.css`). Com a trava de horário desligada (DEV) o pódio publicado também aparece no modal e nos cards.
  - **Limite honesto:** o uid é anônimo; quem limpa o navegador e refaz o check-in ganha outro voto. Mitigações: o QR da sala e o moderador apagar projeto suspeito.
- **Perguntas ao vivo desligadas e Fase 2/3/4 do plano antigo:** a página `codejam.html` com envio de projetos FOI CANCELADA (o envio é no Google). Jam de 2 slots (`slots`) continua
  só anotado, adiado a pedido do Renato ("1 slot apenas"). Falta o Renato definir horário, sala e prêmios, e pedir acesso de organizador no codingjam.dev.
- Testes: `tools/dom/talk-highlight.dom.test.js` (card, modal, estados, calendário, índice, 4 trilhas), `talk-contest`, `contest-moderation`, `contest-results`, `board-contest`,
  `checkin-display` (dom), um caso na `question-moderation.dom.test.js`, `tools/contest/contest-ranking.test.js` (puro), dois em `tools/room/room-board.test.js` e um em
  `event-report/build-report.test.js`. O harness (`tools/lib/dom-harness.js`) carrega `data/talk-highlights.js` na base. Páginas que renderizam card, quadro, moderação ou o
  modal carregam os scripts novos (script tags e `?v=`).

## Mural do telão de LED (FASE 1 FEITA na sessão 12, 2026-10-07; Fase 2 e 3 por fazer)

**Estado (sessão 12):** a Fase 1 está implementada, testada e no `development` (ver "Implementação da Fase 1" no fim desta seção). O texto abaixo é o plano decidido; onde diz "planejado", leia "feito" salvo o que a Fase 2 e a 3 listam.

Página interna `mural.html` (fora do menu, do sitemap e do `check-meta.js` como `INTERNAL_PAGES`, `noindex`, sem header/nav/footer), em tela cheia, que roda no Chrome de um computador plugado no telão de LED.
Mesmo espírito do quadro da sala (`checkin-display.html`, que já roda o dia inteiro numa TV) e do modo telão do sorteio. **Requisitos decididos pelo Renato:**
- **Autônomo e que se corrige sozinho (requisito número 1):** ninguém opera. Não dormir, esconder o cursor, passar as cenas sem clique, recarregar se travar, voltar sozinho se a internet cair.
- **Tempo real:** o que acontece no evento aparece na hora (foto nova, aviso, pódio do Coding Jam, virada de sessão), por escuta do Firestore (`onSnapshot`) a partir do computador do telão
  (poucas leituras, cabe no plano grátis).
- **Sem som** (a fênix, por ora). **Proporção e resolução do telão desconhecidas:** o palco usa unidades relativas e reorganiza o layout pela proporção (container queries); `?tela=LxA` e
  `?proporcao=3:1` SIMULAM (palco enquadrado com moldura e margem segura), sem parâmetro ocupa a janela inteira; `?diag=1` mostra saúde (última cena, erros, conexão) só pro ensaio;
  `?cenas=a,b` filtra e ordena. Mockup aprovado em conversa: cena "Agora e próximas" em 16:9 (4 salas em colunas, "a seguir" embaixo, rodapé com QR e inscritos) e em 3:1 (uma linha).

**Arquitetura (mesmo padrão do site, tudo por dado e injetável):** `data/mural-scenes.js` (repository: cenas com `id`, `type`, `seconds`, `enabled`, `priority` e parâmetros; mais a config do vigia), componentes
PUROS de cena em `components/` (um desenhador por tipo, num registro por tipo, nada de HTML por cena), `features/mural.js` (rodízio: pré-carrega a próxima, aceita INTERRUPÇÕES por prioridade com tempo de vida),
`features/mural-health.js` (vigia e autocorreção), `features/kiosk.js` (Wake Lock, cursor escondido), `features/mural-stage.js` (palco e simulação), `features/mural-live.js` (fontes ao vivo), `pages/mural.js`,
`css/mural.css` (folha própria, como `checkin-display.css`). **Fontes ao vivo = repositories com contrato único (`listen`)**: foto, aviso, pódio, contador; trocáveis e desligáveis por dado.
**Cenas da Fase 1:** agora e próximas por sala (reusa `SCHEDULE` e `resolveEventState`), fotos de edições antigas (as 16 de 2025 já estão em `assets/img/highlights`, mas a 900 px: pro LED precisa dos originais),
patrocinadores (`data/sponsors.js`, mock até os reais; tempo de tela por cota), QR gigante (avaliar o evento `index.html?avaliar=1`, cartão `ingressos.html?cartao=1`), número de inscritos (`event-stats`, o único
número público), dicas e avisos (texto no repositório; aviso por celular é Fase 2), fênix estática (Gumble, `../../../Design/mascote-gumbleton-2026/`), contagem regressiva e agradecimento, **pódio do
Coding Jam ao vivo** (escuta `contest-results/<talkKey>`, com papel picado; entra na frente) e uma **cena de reserva que não depende de rede** (galáxia, logo, hora e "agora").
**Motor de autocorreção (escrever PRIMEIRO, com testes de falha):**
| Falha | Detecção | Correção automática |
|---|---|---|
| Rodízio trava | vigia INDEPENDENTE (Worker/relógio separado; `requestAnimationFrame` NÃO dispara em aba oculta, nada crítico pode depender dele) | recarrega e volta pra cena em que estava |
| Cena dá erro | cada cena num bloco protegido (`try/catch`, `error`, `unhandledrejection`) | pula a cena, tenta de novo depois, o rodízio segue |
| Foto 404 / não carrega | pré-carregamento com tempo limite | tira do rodízio por um tempo, nunca mostra imagem quebrada |
| Internet cai | eventos online/offline e checagem periódica | segue com o que está em memória; reconecta com espera crescente; ao voltar relê o que perdeu e, se ficou fora muito tempo, recarrega |
| Escuta do banco cai ou fica muda | callback de erro e silêncio longo | reabre com espera crescente; fotos: SÓ as já aprovadas/conhecidas, nunca algo novo sem passar pelas regras |
| Vazamento de memória em 8 h | tempo de execução e contagem de erros | recarga preventiva entre cenas, a cada ~2 h |
| Versão nova publicada no evento | confere a versão de tempos em tempos | recarrega na virada de cena |
| Computador dorme | Wake Lock + ajuste do sistema | reacorda |
Testes: jsdom (rodízio, prioridade, cena que falha, vigia que dispara a recarga, queda e volta da rede, palco em várias proporções, cena desligada não atrapalha) + teste de resistência em acelerado +
ensaio de 1 h ou mais no computador e no telão de verdade, desligando o Wi-Fi no meio. **Checklist do computador (o site não faz):** sem suspensão e sem protetor de tela, na tomada, sem atualização
que reinicia, notificações silenciadas, Chrome em `--kiosk`, rede com reserva (cabo ou 4G) se possível. Controle remoto (Fase 2): tela no celular com o login de moderador pra recarregar o mural, fixar
uma cena, pausar e escrever um aviso com tempo de vida; o computador só LÊ, nunca é tocado.
**Fase 2 (a lapidar, ver `IDEAS_BACKLOG.md`, "Mural com fotos das pessoas"):** foto ao vivo (caminho técnico em aberto: nosso site ou álbum do Google Fotos lido por intermediário), aviso por celular,
controle remoto. **Fase 3:** fênix animada (precisa do arquivo; sem som). **Fase 4:** ensaio no hardware real. O iframe do álbum do Google Fotos NÃO funciona (cabeçalho `x-frame-options: SAMEORIGIN`).

**Implementação da Fase 1 (sessão 12).** Raiz de composição: `pages/mural.js` (só liga as peças; nenhuma regra). Tudo é dado ou injetado:
- **Dados** (repositories): `data/mural-config.js` (tempos, vigia, rede, palco), `data/mural-scenes.js` (as cenas: `id`, `type`, `seconds`, `enabled`, `from`/`until`, `requires: { reveal, phases, live }`, `params`),
  `data/mural-sources.js` (fontes ao vivo e o que cada uma faz: `bind.live`, `pick`, `interrupt`, `celebrate`), `data/mural-tips.js` (dicas e avisos, com janela de datas; Wi-Fi, estacionamento e comida
  estão `enabled: false` até a organização mandar o texto).
- **Motor** `features/mural.js` (`createMural`): rodízio com cada cena num bloco protegido, `prepare` com tempo limite, `MURAL_SKIP` (cena sem nada pra mostrar: castigo curto, não conta como falha), cena de
  reserva e HTML de emergência, interrupções por prioridade (`pushInterrupt`, `immediate` corta a cena atual), `reportError` (erro solto da página castiga a cena), retomada na cena de antes da recarga (`ledger`).
- **Regras puras** (dual, testadas no Node): `mural-playlist.js` (qual cena vem, castigo, `?cenas=`), `mural-health.js` (`evaluateHealth`: motivos `stuck`, `scene-failures`, `preventive`, `version`,
  `offline-recovery`; trava anti-laço de recargas; ledger em sessionStorage; relógio num Worker com queda pro setInterval), `mural-network.js` (sonda de internet com espera crescente, NÃO confia no evento `online`;
  sonda = `fetch` no-cors de `https://www.gstatic.com/generate_204`, de fora do site de propósito: o service worker só trata a mesma origem e devolveria cache), `mural-version.js` (assinatura dos `?v=N` do próprio HTML, a cada 10 min),
  `mural-live.js` (`createResilientListener` + `createLiveHub`: reabre com espera crescente, ignora callback da escuta antiga, silêncio longo reabre, `reconnect()` quando a rede volta), `mural-live-sources.js`
  (adaptadores `poll` e `document`, resolvem repositories e chaves por nome), `mural-live-bindings.js` (dado ao vivo -> estado das cenas, interrupção e papel picado só na publicação AO VIVO, via
  `publish-detector.js`, que o quadro da sala também usa), `mural-stage.js` (`?tela=`, `?proporcao=`, `?margem=`, `data-shape`), `mural-now-next.js`, `mural-photo-pool.js`.
- **Cenas feitas** (ids em `data/mural-scenes.js`): `agora`/`agora-2` (agora e próximas por sala; usa mock, logo só com o line-up revelado), `rolando-0` a `rolando-3` ("Rolando agora": UMA sala por vez, 8 s cada, com
  foto de quem fala, nome, cargo, título, texto curto, tags, horário, barra de progresso que anda e "faltam N min"; `params.slot` = posição da sala entre as que têm palestra no ar, sem sala nessa posição a cena não aparece; foto que falha ou passa de
  `speakerPhotoTimeoutMs` (2,5 s) vira iniciais com a cor da trilha; Coding Jam usa o `host` do destaque; o texto curto é o campo opcional `blurb` da palestra (~110 caracteres) ou, sem ele, a `description`; fotos mock vêm de pravatar.cc, trocar pelas reais
  em alta quando chegarem), `selfie` (o telão como PAINEL DE FOTO estilo Instagram: com `params.art` a arte do pôr do sol é o fundo e o nome e a data ficam numa faixa embaixo; sem arte, cartão com logo, nome e fênix; hashtag só quando `params.hashtag` for preenchida, sem animação depois de entrar; fixar com `?cenas=selfie`),
  `abertura` (arte do convite "28/11" em tela cheia, 10 s, SÓ na fase "antes" do evento: ela chama pra comprar ingresso) e `arte-gumbleton` (arte vertical do Gumble, 8 s). **Artes (`type: "art"`, `data/mural-arts.js`, arquivos `assets/img/mural-art-*.webp`):** o formato do telão é DESCONHECIDO,
  então cada arte diz por dado COMO se adapta a qualquer proporção: `fit` (`cover` preenche e corta; `contain` mostra inteira com a própria imagem desfocada no fundo, obrigatório quando a arte tem TEXTO, senão cortar perde palavras; pode ser um objeto por forma do palco) e `focus` (ponto que não pode ser cortado, por forma:
  `ultrawide`, `wide`, `standard`, `tall`). No CSS isso vira `--fit`/`--focus` e `--fit-<forma>`/`--focus-<forma>` (`muralArtMarkup` no kit, reusado pela cena de arte e pelo fundo do selfie). Banner do pôr do sol: `cover`, foco à direita fora do 3:1 (o logo vem DENTRO da arte, à esquerda, e não cabe junto da fênix em 16:9: preferi esconder o logo por inteiro a deixá-lo cortado pela metade);
  convite e Gumble: `contain` (verificado: Gumble em `cover` cortava o selo "GUMBLETON" na tela vertical). Para uma arte nova: copiar o `.webp` e adicionar uma entrada em `MURAL_ARTS`. `fotos-1`/`fotos-2` (fotos de 2025, foto que falha sai por 10 min),
  `patrocinio-master`/`patrocinio-demais` (mock, só revelado), `qr-cartao` (ingressos.html?cartao=1), `qr-avaliar` (index.html?avaliar=1, entra a partir das 17:15, início do encerramento), `inscritos` (`event-stats`, só com total >= `EVENT.tickets.counterMin`),
  `dicas`, `fenix` (imagem estática `assets/img/gumbleton.png`, 833x1000, do mascote aprovado), `podio-jam` (pódio do Coding Jam ao vivo, mock, só revelado), `contagem` (fase antes), `obrigado` (fase depois) e a
  `reserva` (sem rede, fora da lista; sustenta a tela quando nada mais pode). Ligar/desligar/reordenar = editar o dado.
- **Animações (sessão 12, por dado em `MURAL_CONFIG.motion`; só `opacity` e `transform`, rodam na placa de vídeo e NÃO dependem de `requestAnimationFrame`):** a troca de cena é em SEQUÊNCIA (a que sai some em .3 s, a que entra
  começa depois; nunca uma em cima da outra), e como a cena entra vem do dado (`transition`: `rise` padrão, `slide`, `zoom`; o motor põe `data-transition` e `--scene-ms` no elemento). Fotos: zoom lento (Ken Burns) durante todo
  o tempo de tela, movimentos em rodízio (`motion.kenBurns`). Cartões (agora e próximas, dicas, patrocinadores) entram um a um (`.ms-stagger`, `--i` por `muralStagger()`, `--stagger-step` = `motion.staggerMs`). Pódio do Coding Jam:
  3º, 2º e 1º entram nessa ordem (`talkPodiumMarkup` ganhou o 3º parâmetro `{ slotStyle }`, usado só pelo mural; `--reveal-step` = `motion.podiumStepMs`) e o papel picado espera `celebrateDelayMs` (hoje 2,9 s) pra cair na hora do 1º.
  Inscritos: o número sobe de 0 até o total (`features/count-up.js`, puro). **O mural IGNORA "Reduzir movimento" do sistema de propósito** (TV sem ninguém na frente; antes, com a opção ligada, a cena antiga ficava 100% visível por baixo da nova na
  troca): a regra `prefers-reduced-motion` foi removida do `mural.css`. Limite da verificação: no navegador do app a aba fica oculta e o Chrome congela os relógios de animação, então o andamento foi provado avançando `animation.currentTime` à mão
  (zoom 1.10 -> 1.00 em 9 s; atrasos 0.5, 0.62, 0.74, 0.86 s nos cartões; 0.9, 1.8, 2.7 s no pódio); ver ao vivo no ensaio.
- **Palco:** `.mural-stage` é um contêiner de tamanho; todo tamanho é múltiplo de `--u` (1cqmin). A forma (`ultrawide` >= 2.4, `wide` >= 1.5, `standard` >= 1.1, `tall`) só troca o arranjo no CSS. Verificado no navegador em
  1920x1080, 3:1, 4:3 e 1080x1920. Sem parâmetro ocupa a janela (telão de verdade) e liga o modo quiosque (cursor escondido, Wake Lock); com `?tela=`/`?proporcao=`/`?diag=1` o cursor fica. **Margem segura 2%.**
- **Parâmetros:** `?lineup=1` (mostra o mock), `?demo=AAAA-MM-DDTHH:MM` (relógio simulado), `?ensaio=0` (limpa o ensaio guardado na aba; sem isso um `?ensaio=agora` anterior desloca a grade e quebra o `?demo=`),
  `?cenas=a,b`, `?diag=1` (painel: cena, falhas, castigo, último erro, internet, fontes ao vivo, tempo ligado, recargas, pendências, degradado, palco), `?tela=LxA`, `?proporcao=3:1`, `?margem=N`.
- **Rede de segurança na página:** um `<script>` inline recarrega a página se o JavaScript não chegar a iniciar em 45 s (`window.__muralBooted`); a tela de partida (logo e nome) está no HTML.
- **Testes:** puros em `tools/mural/*.test.js` (playlist, health, network/live/version, stage, scenes-logic, bindings, count-up, album-helpers, albums-repository; 76 testes), de tela em `tools/dom/mural-engine.dom.test.js` (23, com relógio falso
  `tools/lib/fake-clock.js`, inclui 8 h de resistência), `mural-scenes.dom.test.js` (36) e `mural-photo-moderation.dom.test.js` (11) e `mural-page.dom.test.js` (18, carrega os scripts do próprio `mural.html` na ordem dele; confere a lista de scripts da página).
  Armadilha: em teste de tela, array vindo de dentro do jsdom não é `deepEqual` de array do teste (outro realm): espalhe `[...x]`.
- **Ainda NÃO verificado (depende do hardware/do Renato):** o ensaio de 1 h ou mais no computador e no telão de verdade com o Wi-Fi desligado no meio; recarga real por `stuck` (nos testes é decisão pura, o `location.reload` não roda no jsdom);
  o Wake Lock num Chrome de verdade; a proporção real do LED; o pódio ao vivo com login de moderador (só emulado). 
- **Pós-queda de energia sem internet:** se o computador ligar sem rede o Chrome mostra a página de erro e o JavaScript do mural nem existe; a página de "sem internet" do Chrome recarrega sozinha quando a rede volta, mas
  testar isso no ensaio (e deixar o endereço do mural como página inicial do Chrome em `--kiosk`).

**Álbuns do Google Fotos (sessão 12, 2026-10-08): cena `album` com vários álbuns, X fotos por passada e vários modelos de exibição.** O iframe do álbum NÃO funciona (`x-frame-options: SAMEORIGIN`), mas a PÁGINA de
compartilhamento pode ser lida e as imagens (`lh3.googleusercontent.com/pw/<token>=w1920-h1080`) carregam em `<img>` do nosso site (testado de `gdgcampinas.github.io`). O navegador do mural não lê a página (sem CORS), então há um
INTERMEDIÁRIO em `DevFestIA/tools/album-proxy/` (README lá): leitor puro `parse-album.mjs` (cada foto é um array `[id,[url,w,h,...],takenAt,chave,fuso,addedAt,...]`, lido com `JSON.parse` item a item, falha com `ok:false` se o formato mudar),
`google-photos-repository.mjs` (link curto em dois passos: User-Agent simples recebe o 302, o de navegador recebe uma página sem fotos), `album-service.mjs` (cache de 45 s no ao vivo e 10 min nos demais, UMA busca para pedidos simultâneos, última lista boa
`stale: true` quando o Google falha), `album-handler.mjs` (HTTP e CORS, independente de provedor), `worker.mjs` (Cloudflare Worker), `dev-server.mjs` (local). Os LINKS dos álbuns ficam só no segredo `ALBUMS` do intermediário (JSON `{ id: link | { url, live } }`),
NUNCA no repositório (público; a chave do link dá acesso). Álbuns configurados: `ao-vivo` (ao vivo, 45 s), `elotech-agibank` (178 fotos, 93% retrato), `devfest-2025` (300 fotos, até 4032 px), `gdg-talks-bosch-2026` (Bosch 26/08/2026, "IA na Prática: BigQuery, RAG e Multi-Agentes no GCP", 72 fotos, 62 em pé; substituiu o de 2025). Para ACRESCENTAR um álbum: (1) entrada em `data/mural-albums.js`, (2) cena `type: "album"` em `data/mural-scenes.js`, (3) o Renato atualiza o segredo `ALBUMS` do Worker com o JSON inteiro (`npx wrangler secret put ALBUMS`). O endereço do Google Fotos pode vir com `/u/2/` (conta logada); funciona assim mesmo.
- **Mural:** `data/albums-repository.js` (repository HTTP: lê `<proxyUrl>/albums/<id>`, limpa os dados e guarda a última lista boa no localStorage), `data/mural-albums.js` (álbuns: `id`, `label`, `live`, `pollMs`, `order`: newest/oldest/shuffle),
  `data/mural-album-models.js` (modelos: `collage` 6, `portrait-strip` 4 retratos, `polaroid` 5, `feature` 1+3, `mosaic` 12; `count`, `min`, `prefer` orientação, `tiles` tamanho pedido ao Google; `auto` escolhe pela orientação: >=60% retrato = faixa, >=60% paisagem = colagem, misto = destaque). **REGRA DO RENATO (2026-10-08): o telão NUNCA mostra uma foto sozinha** (só a arte do selfie é uma imagem só): o modelo `single`, a cena `photos` (fotos locais de 900 px) e o zoom Ken Burns foram REMOVIDOS; cada modelo tem `min` (collage 4, strip 3, polaroid 3, feature 4, mosaic 8) e com menos fotos a cena vira `MURAL_SKIP` até o álbum encher (não baixa nada),
  `components/mural-scenes/mural-album-scene.js` + um arquivo por modelo em `album-models/`, `features/album-photo-url.js` (`=w..-h..` e orientação), `album-models.js` (`chooseAlbumModel`, `orderAlbumPhotos`), `new-items-detector.js`, e a fila `createPhotoPool` generalizada (`keyOf`, `take(count, accept)`, `replace`).
  **QR do álbum ao vivo (2026-10-08):** cena `qr-album` ("Mande sua foto", `type: "qr"`, `params.album`). O QR leva a `<proxyUrl>/join/ao-vivo`, rota do Worker (`album-handler.mjs`, `service.joinUrl`) que dá 302 pro convite do álbum SÓ se ele for `live` (álbum de evento passado nunca devolve o link); o link continua só no segredo. O destino do QR é resolvido por `features/qr-targets.js` (puro, injetado na cena: `params.path` = página do site com o ensaio junto, `params.album` = convite; sem intermediário a cena some). O QR "Monte seu cartão Eu vou!" (`qr-cartao`) saiu do rodízio (a plateia já está no evento). O `qr-avaliar` segue (a partir das 17:15, ver o ajuste de horário do fim do evento).
**Momentos da grade e agradecimento (2026-10-08):** os blocos combinados do `DAY_PLAN` (`data/schedule.js`) ganharam `moment` (`registration`, `opening`, `lunch` 12:00 às 13:20 (grade de 2026-10-16), `back-to-room` 13:20 às 13:30, `closing` 17:15 às 18:00; o coffee entra como `coffee` quando o horário vier) e a cena liga por `requires.moments: [...]` (`ctx.moment` = `moment` do bloco no ar; `features/mural-playlist.js`). Mudar o horário do almoço é editar SÓ a grade. Cena `agradecimento-patrocinio` (`type: "sponsors"`, `params.layout: "thanks"`, todas as cotas juntas, `kicker`/`title` por dado) entra no almoço e no encerramento (mock até os logos reais). `schedule.dev.js` (gitignored) precisa dos mesmos `moment`.
**Controle remoto do mural: avisos ao vivo, fixar/pausar, recarregar e emergência (2026-10-08).** UM documento Firestore `mural-control/current` = `{ notices: [{ id, text, kind: "info"|"alert", until }], emergency: { text, since } | null, hold: { sceneId | null, until } | null, reload: número, edition, updatedAt }`. O moderador grava pelo celular (`mural-controle.html`, login Google, feito pro celular) e o mural do telão só LÊ por escuta (fonte `control` em `data/mural-sources.js`, `bind.handle: "control"`; `window.muralControlRepository`, `data/mural-control-repository.js`).
- **Regras puras e aplicador** (`features/mural-control.js`, dual, `tools/mural/control.test.js`): reducers do moderador (`addNotice`, `removeNotice`, `holdScene`, `releaseHold`, `armEmergency`, `disarmEmergency`, `orderReload`: documento entra, documento sai) e `createMuralControl` (aplicador do telão: `live.notices`, `live.emergency`, `mural.hold/release/pushInterrupt`, recarga). Limites e durações em `MURAL_CONFIG.control` (5 avisos, 140 caracteres, emergência 160, durações de aviso 1/2/5/15/60 min (padrão 5) e de pausa 5/15/30/60 (padrão 15)). Avisos têm validade e somem sozinhos; a pausa/fixação também (`until`); a EMERGÊNCIA não tem validade (para tudo até desarmar). A emergência vence a pausa.
- **Motor** (`features/mural.js`): `hold({ sceneId, untilMs, critical })` PARA o rodízio numa cena (`sceneId` null = a que está no ar) e `release()`; parado, só renova o prazo do vigia (`holdCheckMs`), sem redesenhar; interrupções (pódio) não cortam; cena fixada sem nada pra mostrar ou que falha é SOLTA (nunca laço); a emergência (`critical`, cena `MURAL_EMERGENCY_SCENE` fora do rodízio e do `?cenas=`) nunca é solta sozinha e, se falhar, o HTML de emergência segura a tela. **Vigia** (`mural-health.js`): com o rodízio parado (`held`) a recarga preventiva e as pendentes (versão nova, volta da internet) ESPERAM; travar de verdade (`stuck`) continua valendo; `urgent: ["remote-reload"]` recarrega na hora (sujeito à trava anti-laço).
- **Recarregar:** o campo `reload` é um número (a hora do pedido); o mural guarda o último que viu no `ledger` (sessionStorage, `controlToken`): a 1ª leitura é só o ponto de partida, valor novo recarrega UMA vez e o valor guardado sobrevive à recarga (sem laço).
- **Cenas:** `aviso` e `aviso-2` (`type: "notice"`, `requires.live: "notices"`, entram na frente quando chega aviso novo) e `emergencia` (`type: "emergency"`, vermelha, cobre o palco inteiro até o rodapé), em `components/mural-scenes/mural-notice-scene.js`. Todo texto do moderador passa por `escapeHtml`.
- **Tela do moderador** (`mural-controle.html`, `pages/mural-controle.js`, `features/mural-control-panel.js`, `components/mural-control-panel.js`, `css/mural-controle.css` e `css/mod-tools.css` compartilhado com `mural-fotos.html`): frases prontas (`data/mural-notices.js`), aviso com tipo e validade, lista de avisos no ar com "Remover", pausar/fixar cena (nomes em `label` de cada cena de `data/mural-scenes.js`, `muralScenesRepository.options()`), recarregar e emergência em DOIS toques (o 1º pede confirmação e expira em 5 s). O formulário é desenhado uma vez (o que a pessoa digita nunca é apagado); só as áreas `data-slot` são refeitas. Testes de tela: `tools/dom/mural-control-panel.dom.test.js`.
- **Regras do Firestore** (`DevFestIA/firebase/firestore.rules`, bloco `mural-control`, `noticeOk`): só o moderador grava, só o documento `current`, formato fechado, mural lê pelo id (login anônimo), ninguém lista nem apaga. 4 testes em `tools/questions/mural-rules.test.js`. **O Renato precisa COLAR as regras de novo no console** (`pbcopy < /Users/renatoramos/Documents/Projects/GDGCampinas/FrontEnd/DevFest-Campinas-2026/DevFestIA/firebase/firestore.rules`). Moderador = a lista de `isModerator()` (hoje só `gdgcampinascontato@gmail.com`; os 6 e-mails entram depois).
- **Cuidado:** a validade (`until`) usa o relógio do celular do moderador contra o do computador do telão; os dois sincronizam sozinhos, mas relógio errado de um deles encurta ou alonga o aviso.
**Vídeo no mural (2026-10-08, hoje sem som).** O vídeo da edição de 2025 (`DevFest Campinas 2025.mp4`: 672 MB, 4096x2160, 1:58, montagem com trilha musical e depoimentos legendados) foi cortado em 9 clipes de 10 a 16 s (2048 de largura, H.264, áudio AAC nivelado, entrada e saída suaves; ~85 MB no total) por `DevFestIA/tools/video/encode-clips.sh` a partir de `DevFestIA/tools/video/cuts-2025.json` (os cortes são dado; os arquivos NÃO ficam no repositório, que é público).
- **Caminho dos arquivos:** anexos de uma release do GitHub (`mural-video-2025`) -> rota `/media/<arquivo.mp4>` do Worker (`media-service.mjs`, `MEDIA_BASE` em `wrangler.toml`; o GitHub não manda CORS, então o Worker entrega com CORS e cache da borda) -> o mural baixa ANTES (`features/video-cache.js`: um clipe de cada vez, guardado no Cache Storage do navegador, então a recarga de 2 em 2 horas não rebaixa; entrega `blob:` à cena). Sem intermediário ligado ou sem clipe baixado a cena não aparece. `?videos=<endereço>` troca a origem (teste).
- **Cena `video`** (`components/mural-scenes/mural-video-scene.js`, dado em `data/mural-videos.js`: `clips` com `seconds` real e `fit`/`focus` por forma de telão, e `playlists` com a regra de som): cada vez que a cena volta toca o PRÓXIMO clipe da lista; o tempo de tela é a duração do clipe + folga (o motor agora aceita `render` devolvendo `seconds`). Cenas no rodízio: `video-2025`, `video-2025-2` (sempre) e `video-2025-intervalo`, `-2` (só no almoço e no encerramento, `requires.moments`).
- **Som: DESLIGADO (decisão do Renato, 2026-10-08: "o som não ficou legal").** Os clipes tocam SEMPRE mudos. O mecanismo continua pronto e por dado: `features/video-sound.js` (puro) + `sound: { moments, phases }` na playlist de `data/mural-videos.js`; pra religar basta pôr essa regra de volta (momentos da grade como `lunch` e `closing`, fases `before` e `after`) e usar o comando do quiosque com `--autoplay-policy=no-user-gesture-required`. Sem som, o comando do quiosque normal basta.
- **Detalhe:** cena pulada por falta de clipe fica de castigo `skipCooldownMs` (60 s): no primeiro minuto depois de abrir o mural o vídeo ainda pode não aparecer.
**Telão acolhedor (sessão 14, 2026-10-09; foco: entrada E evento; identidade: cores do Google + Gumble; nada é obrigatório: cada cena é um item de `data/mural-scenes.js` com `enabled: false` pra desligar).** Cenas novas, todas por dado e sem regra nova (exceto os tipos de aviso):
- **Time** (`type: "team"`, `components/mural-scenes/mural-team-scene.js`, `time-1`/`time-2`): uma pessoa de `data/team.js` por passada (foto grande, nome, grupo, cargo e a mini-bio cortada em palavra inteira por `muralShorten`), "Gente como você, de casa". Foto que falha cai nas iniciais. O rodízio entre passadas é `features/mural-rotation.js` (`createRotation`, cursor por chave, compartilhado entre entradas).
- **Mensagem** (`type: "message"`, `mural-message-scene.js`, `data/mural-messages.js`, regras puras `features/mural-messages.js`): conjuntos `icebreaker` (10 perguntas, uma nova por passada), `welcome` ("Primeira vez aqui? Você está em casa", com `{shirt}` em `MURAL_MESSAGE_VARS`: vazio = texto sem cor, preencher depois) e `greeting` (Bom dia/Boa tarde/Boa noite pelo fuso do evento; "Boa volta!" no bloco `back-to-room`). Gumble no canto (`params.mascot`). O quebra-gelo entra no almoço/café/volta (`moments`) e quando o moderador anuncia uma PAUSA (`requires.live: "break"`).
- **QR da comunidade** (`qr-comunidade`, `qr-comunidade-entrada-e-fim`): `features/qr-targets.js` ganhou `params.link` (endereço de fora por nome, vindo de `CONTACT` em `data/contact.js`, aqui o `linktree`): almoço, encerramento, entrada (`before`) e depois (`after`).
- **Linha do dia** (`type: "day-timeline"`, `features/mural-day-timeline.js` pura, `linha-do-dia`): a grade como faixa de blocos (largura = duração), passado apagado, bloco no ar pulsando, "Já vivemos N de M blocos", "A seguir". Só com o line-up revelado.
- **Daqui a pouco** (`type: "teaser"`, `data/mural-teasers.js`, `features/mural-teasers.js`): a atração (Coding Jam por `highlight`, encerramento por `moment`, ou hora fixa `at`; o sorteio está `enabled: false` até haver horário) dentro da janela `leadMinutes`, com contagem mm:ss que anda.
- **Anúncios ao vivo** (controle remoto, `mural-controle` e admin > Telão): os avisos ganharam TIPOS (`MURAL_CONFIG.control.kinds`: `info`, `alert`, `quote` = frase do momento com aspas grandes, `countdown` = relógio até a hora marcada, `break` = pausa que liga o quebra-gelo por `liveByKind`) e botões prontos (`announce` em `data/mural-notices.js`: Foto da galera, Sorteio, Pausa para o café), com o tempo (1/2/5/10/15 min, 1 h; em contagem é "acontece em"). **Regra do Firestore:** `noticeOk` aceita os 5 tipos (JÁ no repositório e testada; o Renato precisa COLAR as regras de novo).
- "Hora da foto" e "sorteio daqui a pouco" NÃO têm horário fixo: o moderador dispara a contagem ao vivo.
- **Mural de recados (Fase B):** a plateia (inclusive na ENTRADA, sem check-in) escaneia o QR `qr-recados` do telão e abre `recado.html` (`features/wall-submit.js`, `components/wall-submit.js`, frases em `data/wall-texts.js`): escolhe uma de 3 perguntas (`data/wall-config.js`), escreve até 120 caracteres (apelido opcional de até 30) e envia. Vai pro Firestore `mural-wall/<uid>_wall-<1..3>` como `pending` (até 3 por aparelho; o limite vem do banco, então recarregar não zera). Antes de enviar passa pelo filtro de primeira linha `features/wall-text.js` (palavra ofensiva da `blocklist` sem acento/leet, link, e-mail, telefone); quem decide é SEMPRE o moderador. **Moderação:** admin > Recados (`features/admin-wall.js`, `components/admin-wall.js`, regras puras `features/wall-moderation.js`): fila para aprovar, no telão (tirar do ar), recusados e tirados do ar (devolver); o cartão "Recados para aprovar" da Visão geral conta os pendentes. **Telão:** a fonte `wall` (`kind: "query"`, `queryListenOpen` em `features/mural-live-sources.js`) escuta SÓ os aprovados (`status == "approved"`; a regra só deixa o telão listar aprovado) e as cenas `recados-buscar`, `recados-recado` e `recados-significou` (`type: "wall"`, `mural-wall-scene.js`) mostram notinhas coloridas (cores do Google), 6 por passada, página seguinte a cada volta, só com 3 ou mais recados da pergunta. Tirar do ar some do telão na hora. **Regras do Firestore** (`match /mural-wall`): create só `pending` no espaço do aparelho, update só do moderador (`status` em approved, rejected, hidden), nunca apaga; testes em `tools/questions/wall-rules.test.js`. `recado.html` está em `INTERNAL_PAGES` (noindex). O envio fecha com `WALL_CONFIG.open = false` (some o QR e a página avisa "encerrados").
- **Marca nas telas (autorizado pelo Renato em 2026-10-09: "Gumble e logo do GDG Campinas, sempre"):** os arquivos moram em `data/brand.js` (`BRAND`: `mascot`, `logo`, `icon`) e a marcação em `components/brand.js` (`mascotMarkup`, `logoMarkup`; imagem que não carrega some sozinha por `onerror`) e `muralMascotMarkup` no kit das cenas. Usados em: estados vazios do admin (`adminEmptyMarkup`), barra do admin (logo) e porta de entrada (mascote), página `recado.html` (cabeçalho e estados de envio), cenas de mensagem e cenas de fase do telão (contagem de antes e agradecimento). Ao criar tela ou cena nova, reusar essas peças.
- **Recados NO SITE (2026-10-09, pedido do Renato):** `recado.html` agora é uma página do site (casca completa: cabeçalho, menu, rodapé, PT e EN), no menu como **"Recados no telão"** (`SITE_PAGES`, id `recados`); o QR do telão leva à mesma página (sem o endereço escrito embaixo: `params.showUrl: false`). **Janela de envio: 08:00 às 17:30 do dia do evento** (`WALL_CONFIG.window.from/until`, ISO com fuso; regra pura `features/wall-window.js` `wallPhase` = before/open/closed; `open: false` fecha na hora). Antes: a página diz quando abre ("das 08:00 às 17:30"); depois: "encerrados"; e a página aberta desde cedo recusa o envio se a janela fechar (`phaseOf` conferido no envio). O QR do telão (`qr-recados`) só entra dentro da janela. **Convites no site** (`features/wall-invite.js`, `components/wall-invite.js`): cartão com o Gumble no topo da home (`#wallInvite`, some e volta sozinho conforme a janela) e link "Quer deixar um recado para o telão?" dentro do "obrigado" depois de avaliar uma palestra (home, grade e palestrantes; parâmetro `invite` de `initFeedbackFlow`). Textos em `data/wall-texts.js` (`{from}`/`{until}` viram as horas), traduzidos em `data/i18n/en.js` e registrados em `LOCALIZED_DATASETS` (app.js). A lista dos aprovados NÃO aparece no site (decisão padrão; pode vir depois, limitada aos 24 mais novos). **NÃO feito:** trava de horário no banco (as regras ainda aceitam recado fora da janela; a janela vale na página, no QR e nos convites): se o Renato quiser, entra como interruptor `wallWindowEnforced()` nas regras.
- **Legendas nos vídeos do telão (2026-10-09):** os clipes tocam MUDOS, então a fala aparece em texto por cima: `data/mural-captions.js` (frases com tempo por clipe; `burned: true` no que já tem legenda gravada, hoje só `chegada`), `features/mural-captions.js` (`captionAt`, pura) e a faixa `.ms-video-sub` na cena de vídeo (relógio de 150 ms lendo `video.currentTime`; texto escapado; some no vão entre frases). A etiqueta "DevFest 2025: ..." foi pro canto de cima. Transcrição inicial pelo Whisper (`whisper-cpp`, modelo `ggml-small.bin`) e REVISADA à mão (`DevFestIA/tools/video/captions-review.md`, com as dúvidas e o passo a passo pra refazer). O vídeo NÃO muda (o `ffmpeg` local não grava legenda). A cena de vídeo também passou a tentar tocar de novo (`playRetries` 20, `playRetryMs` 500) quando o navegador pausa o vídeo pra economizar energia. Teste local com os arquivos do Mac: `python3 DevFestIA/tools/video/serve-clips.py` (porta 8099, com CORS) e o mural aberto em `http://localhost:8080` (do `https` o Chrome bloqueia).
- **Patrocínio Master = Google Developer Groups (2026-10-10):** `data/sponsors.js` tem o Master REAL (substituiu o mock "Tecnova Sistemas"; os outros tiers seguem mock): logo horizontal OFICIAL do Brand Guide for Organizers (slide 13, versão de texto escuro, `docs/assets/brand/google-developer-groups.webp`, só reduzido, NUNCA redesenhar), link `https://gdg.community.dev/`. Regras da marca: ícone colorido à esquerda e texto à direita; branco em fundo escuro (o card do site e do telão tem caixa branca, por isso a versão escura); nunca empilhar nem recriar por IA (o lockup empilhado do guia é "Group" no singular com "Editable Location"). A seção só aparece com `reveal` (site) ou no modo DEV (`/DEV/patrocinio.html`). Teste: `tools/dom/sponsors.dom.test.js`.
- **Runner do CI fixo (2026-10-14):** os 5 workflows usam `ubuntu-24.04` em vez de `ubuntu-latest` (o GitHub migra o `latest` para o Ubuntu 26 em 2026-10-19). Voltar para `ubuntu-latest` (ou subir para `ubuntu-26.04`) só DEPOIS do evento, conferindo o CI.
- **URL do telão = produção, sempre (2026-10-14):** `js/pages/mural.js` limpa o modo DEV e o ensaio gravados na aba (`sessionStorage`, que o `app.js` usa pro resto do site) quando a URL não traz `?lineup=` / `?ensaio=`. Assim `telao.html` sem parâmetros nunca mostra line-up mock nem grade deslocada, mesmo numa aba que já foi usada em modo teste.
- **LISTA DE ESPERA dos ingressos (2026-10-16, LIBERADA em produção: `EVENT.tickets.waitlist.public: true`, regras do Firestore já coladas pelo Renato):** os ingressos ainda não abriram, então o site oferece "Avise-me quando abrir". Cartão "Ingressos em breve" (3 passos + formulário nome e e-mail) na home e em `ingressos.html#waitlist`; grava `waitlist/<uid>_interest` (1 por aparelho; 2º cadastro = recusado pela regra = "você já está na lista"); dado pessoal: só o moderador lista e apaga (regras `match /waitlist` já no arquivo, **você cola**), NUNCA entra na limpeza de dados de teste (`purge.test.js` garante). Peças: `data/waitlist-{config,texts,repository,moderation-repository}.js`, `features/waitlist-rules.js` (validação, dedupe, CSV, e-mails), `features/waitlist.js`, `components/waitlist.js`, `css/waitlist.css`; modo em `features/tickets.js` (`applyWaitlistMode`: com `waitlist.enabled` e (`public` ou DEV) tira o link de compra, `salesOpen=false`, o botão do cabeçalho/barra/hero/cartões vira "Avise-me quando abrir" -> `ingressos.html#waitlist`; ticker "Ingressos: em breve" via `tickerStatus`). Pra ABRIR as vendas: `waitlist.enabled: false` e `salesOpen: true`. Pra LIBERAR a lista em produção: `waitlist.public: true` (depois de colar as regras).
- **Ingressos REAIS preparados (2026-10-17, só em DEV até abrir):** `data/tickets.js` tem os 2 tipos do Sympla: **Ingresso Grátis** (R$ 0) e **Ingresso + Kit Camiseta** (R$ 45,10 = o que o comprador paga; a taxa do Sympla NÃO é detalhada no site, decisão do Renato), 100 vagas cada (selo "Só 100 vagas", escassez REAL: se mudar as vagas no Sympla, mudar o selo), sem VIP. Certificado só "para quem fizer check-in em ao menos uma palestra" (o certificado profissional ainda não foi feito, ver IDEAS_BACKLOG). Preço com centavos só quando precisa. Os tipos aparecem em DEV ou quando `salesOpen: true` (`ingressos.js`). Prévia em DEV: `ingressos.html?lineup=1&vendas=1` (`applyWaitlistMode` com `previewSales`, ignorado em produção). **PRA ABRIR:** 1) o Renato deixa os 2 ingressos VISÍVEIS no Sympla (hoje "OCULTO"); 2) só depois trocar no `schedule.js` `waitlist.enabled: false` e `salesOpen: true` (a ordem evita clicar e cair numa página sem ingresso). Opcional: `soldOut` por tipo pra voltar a lista quando esgotar.
- **Página Ingressos em "lista de espera" (2026-10-17):** enquanto `EVENT.tickets.waitlistOn` e o line-up não está revelado, o bloco de tipos vira `components/tickets-soon.js` ("Estamos preparando os ingressos": 3 cartões-fantasma bloqueados SEM nome nem valor + botão `#waitlist`, que abre o formulário sem recarregar via `hashchange`), e o botão "Já vou! Gerar meu cartão" some (ninguém tem ingresso ainda; volta sozinho quando `salesOpen: true`). Em modo DEV/revelado aparecem os cartões de ingresso de sempre. `soonCards` em `WAITLIST_CONFIG`; ícone `lock` em `data/icons.js`.
- **Admin > Lista de espera (2026-10-16):** seção nova `lista-de-espera` (moderador e dono): total de PESSOAS (e-mail repetido em 2 aparelhos conta uma vez, com aviso), lista do mais novo pro mais antigo com busca, **Baixar CSV** e **Copiar e-mails** (sem repetidos, prontos pro campo Cco; CSV com BOM e fórmulas neutralizadas com apóstrofo) e **Remover** em dois toques (pedido de saída da lista). Peças: `features/admin-waitlist.js`, `components/admin-waitlist.js`, textos em `ADMIN_WAITLIST` (`data/admin-sections.js`), cartão "Lista de espera" na Visão geral (conta no servidor a cada 60 s). Rodar as regras: `DevFestIA/tools/questions/run-rules-tests.sh`. Regras do Firestore: o arquivo já tem `match /waitlist/{docId}`; o Renato cola com `pbcopy < /Users/renatoramos/Documents/Projects/GDGCampinas/FrontEnd/DevFest-Campinas-2026/DevFestIA/firebase/firestore.rules` ANTES de liberar a lista em produção (`waitlist.public: true`).
- **Telão com dados de PRODUÇÃO (2026-10-14):** `telao.html` carrega SÓ `data/schedule.js` (não carrega mais `schedule.dev.js`, que existia só como override local): os nomes das trilhas e a grade do telão são sempre os de produção. As cenas de patrocínio e o vídeo da FIAP (`video-fiap`) NÃO exigem mais `reveal`: antes da revelação a cena de patrocinadores mostra só as marcas `public: true` (`createSponsorsScene({ publicTiers })`, o mesmo filtro `publicSponsorTiers` do site), então em produção o telão mostra Master (Google Developer Groups) e Pleno (FIAP) e o vídeo da FIAP; os mocks continuam escondidos. A grade e o line-up do telão continuam atrás da revelação.
- **Página do telão renomeada (2026-10-14):** `mural.html` virou **`telao.html`** (mesma página, mesmo código: `js/pages/mural.js`, `css/mural.css` e os nomes internos continuam `mural`). O endereço antigo `mural.html` continua existindo só como redirecionamento que guarda `?query` e `#hash` (quiosque e favoritos antigos seguem funcionando). `mural-controle.html` e `mural-fotos.html` NÃO foram renomeadas. Links novos: `.../telao.html?lineup=1&ensaio=0&cenas=<id>&diag=1`.
- **Cartões do site (2026-10-14):** a largura do cartão de patrocínio tem teto por cota (`--tier-max`), para o cartão único (FIAP no Pleno) não esticar a linha inteira.
- **FIAP liberada em produção (2026-10-14):** `public: true` em `data/sponsors.js`; em produção aparecem Master (Google Developer Groups) e Pleno (FIAP), os mocks continuam escondidos. O vídeo da FIAP (`video-fiap`) continua atrás da revelação (`requires: reveal`), e as cenas de patrocínio do telão também.
- **Layout das cenas de patrocínio (2026-10-14):** `layout: "compact"` (css/mural.css) é pra cenas com várias cotas (`patrocinio-apoio`): cotas em 2 COLUNAS, cartões de largura fixa (34u) centralizados, logo de 9u. Sem ele o card único de cada cota fica grande e estoura a tela. Conferido em 1920x1080, 1024x768 e 1080x1920 (tudo cabe, rodapé livre). Cena de UMA cota só (Master): `.ms-tier:only-child` ocupa o palco (cartão de 78u, logo de 26u, nome da cota de 3,6u). Telão do evento: sinal 1080p HD (informado pelo Renato); o painel de LED do contrato de 2025 (Equalize Eventos, FATEC) era P3.9 de 4x3 m, ou seja ~1024x768 nativos (4:3): por isso testar SEMPRE 16:9 e 4:3. `--u` é 1cqmin (menor lado do palco). Conferir sempre que uma cena de cotas ganhar grupo novo. (O PDF do contrato tem dados pessoais: não copiar pro repositório.)
- **Cotas de patrocínio e vídeo da FIAP (2026-10-14):** as cotas seguem a tabela comercial, sem mostrar preço nem limites no site: Master, Especialista, Sênior, Pleno, Júnior, Intern, Cota Permuta e Apoio (`id`s estáveis em `data/sponsors.js`; estilo em `data/sponsor-tiers.js`; cor por `data-tier` em `css/styles.css`; inglês: Senior, Mid-level, Junior, Intern, In-kind partner, Supporter). Mocks só redistribuídos. FIAP é Pleno e REAL, mas sem `public: true`, então só aparece em DEV ou depois da revelação (logo vetorial do `.ai` oficial em `assets/brand/fiap.webp`). O telão ganhou a cena `video-fiap` (`requires: reveal`, playlist `fiap`, clipe `fiap-institucional.mp4`, 15 s, SEM áudio, 1920x1080, anexado à release `mural-video-2025`) e a cena `patrocinio-apoio` (Júnior, Intern, Permuta, Apoio). Fonte do vídeo: `~/Downloads/WhatsApp Video 2026-10-14 at 11.06.37.mp4`.
- **Trilha Front/Back/Data (2026-10-13):** o nome é "Front-end / Back-end / Data - Full Stack" (`label`) e "Front/Back/Data - Full Stack" (`shortLabel`) em `TRACKS` (`data/schedule.js`), no cartão de compartilhamento (`shareCard.trackWeb`) e na imagem `og-image.png` (regerada de `DevFestIA/design/og-image.html`, tracks em 2 colunas porque o nome é longo; rodar o Chrome headless como em `build-brand-assets.sh`).
- **Nome da trilha (2026-10-13):** a trilha `mentoring` aparece como "Carreira em Tecnologia" em todo lugar (`label` e `shortLabel` em `TRACKS` de `data/schedule.js`; em inglês "Technology Career"). O antigo "Carreira" curto saiu do dicionário.
- **Revisão de inglês (2026-10-10):** varredura das páginas públicas em `?lang=en` comparando PT x EN (texto igual nos dois = sem tradução). Entraram em `LOCALIZED_DATASETS` (app.js): intro, banner (`alt` via `t()`), benefícios do Patrocínio, patrocinadores (descrições e nome da cota), comunidades parceiras, depoimentos, "Quem somos", Time (cargo e as 17 mini-bios), Código de conduta e regras do sorteio; cabeçalhos fixos do HTML ganharam `data-i18n` (Patrocínio e Time). Nomes próprios (marcas, pessoas) não se traduzem: `check-i18n.js` pula `name` de quem tem `imageUrl`/`photo`/`link`/`quote`; `tier` e `alt` agora são conferidos (alt vindo de `t()` já vem traduzido). O check também lê os dados de Patrocínio, Time, Código de conduta e Sorteio. FORA do escopo, de propósito: line-up mock (palestras e palestrantes: o conteúdo é do line-up, não do site), telão, quadros de sala, admin e moderação (PT, equipe).
- **Patrocínio em PRODUÇÃO só com o Master (2026-10-10):** marca com `public: true` em `data/sponsors.js` aparece em produção MESMO antes da revelação geral (`reveal`); as demais (mocks) só em DEV ou depois da revelação. `features/sponsors.js` (`publicSponsorTiers`, `initSponsorsSection`) é usado por Home e Patrocínio (sem bloco duplicado). A página Patrocínio agora tem também Comunidades parceiras (atrás da revelação, `initPartnerCommunitiesSection`) e Realização; comunidades viraram tiles só de logo (`showName:false`), Realização um card com o logo completo do GDG.
- **Produção só com o real (2026-10-10):** em produção aparecem só o Master (Google Developer Groups, `public: true`) e a Realização; as Comunidades parceiras (mock) SOMEM sem aviso até a revelação (`initPartnerCommunitiesSection`). Realização = logo do GDG Campinas + "by" + logo empilhado do Google Developer Groups (`data/realization-by.js`, `assets/brand/google-developer-groups-stacked-dark.png`: o empilhado enviado pelo Renato, SÓ recolorido pra texto branco com fundo transparente, 252 px; trocar pelo arquivo oficial em alta quando houver). Padrão visual: cards de patrocínio com caixa BRANCA (logo do Master = horizontal oficial de texto escuro, `google-developer-groups.webp`); a Realização fica em fundo escuro com letra branca; Master segue o padrão dos cards (logo em cima, texto embaixo), só maior. O rodapé diz "realizado pelo GDG Campinas by Google Developer Groups".
- **Cards de patrocínio (2026-10-10):** a apresentação de cada cota é dado (`data/sponsor-tiers.js`, por `id` estável da cota em SPONSORS: o `id` vira `data-tier`, `description` sim/não; o nome `tier` é traduzido por igualdade de texto como qualquer dado); `components/sponsor-card.js` recebe `{ showDescription }` e só mostra o nome em texto quando o card não tem descrição (o logo já traz o nome; fica no `alt`). CSS por `data-tier` em `css/styles.css`: Master = card largo (logo grande + texto), Especialista 2 por linha, Senior/Intern preenchem a linha, Apoio compacto sem descrição; cor por cota (`--tier`), pílula no rótulo, hover com elevação e foco visível. O telão tem layout próprio e não mudou.
- **Cena que espera conteúdo (`MURAL_WAIT`, 2026-10-09):** além do `MURAL_SKIP` (nada pra mostrar, descansa `skipCooldownMs` = 60 s), o motor tem `MURAL_WAIT` (conteúdo existe mas ainda chega, descansa `waitCooldownMs` = 5 s). A cena de vídeo usa quando os clipes ainda estão baixando: antes o vídeo demorava ~1 min a aparecer depois de abrir o mural. Release `mural-video-2025` publicada e Worker com a rota `/media` no ar (testado em produção).
- **DEV dos recados:** `DEV/recado.html` e o modo DEV abrem a janela de envio (`wallPhase(now, config, { devMode })`, `isDevModeStored()`) pra testar a qualquer hora; o interruptor `open: false` ainda fecha.
- **Fase C (estudo, sem código):** `DevFestIA/project-docs/ESTUDO_NUMEROS_AO_VIVO.md` (contador de presença e cidades: o que o dado permite, caminhos, custo e a decisão do Renato).
**Área de admin** (`admin.html`, sessão 14, 2026-10-08; interna, `noindex`, fora do menu e do sitemap, sem versão `/DEV/`, pensada pro celular do moderador): a central de CONTROLE da equipe (telão, palestras e moderação num lugar só). **Não é configuração nem alimentação do site** (essa ideia ficou só no `IDEAS_BACKLOG`). Plano e palavras do Renato: `DevFestIA/handoff/PLANO_ADMIN.md`. Sem regra nova do Firestore, sem documento novo, sem custo.
- **Casco:** `features/admin-session.js` (login único: restaura a conta Google que o Firebase já guarda entre telas; `onChange`), `features/hash-router.js` (rotas `#visao-geral`, `#telao`, `#fotos`, `#palestras`, `#atalhos`, `win` injetável), `features/admin-shell.js` + `components/admin-shell.js` (porta de entrada se não houver login; com login, conta, título e a seção da rota). Cada seção é `mounts[id](containerEl) -> { stop }`: o casco cria um contêiner NOVO por visita e chama o `stop` da seção anterior ao sair (nenhuma escuta do Firestore fica aberta fora da seção na tela); seção sem tela ou que lança vira aviso no lugar, sem derrubar as outras. Raiz de composição: `pages/admin.js`. Tudo por dado em `data/admin-sections.js` (`ADMIN_SECTIONS`, `ADMIN_SHORTCUTS`, `ADMIN_TRACK_LINKS`, `ADMIN_OVERVIEW`, `ADMIN_TALKS`; este arquivo SUBSTITUIU `data/team-tools.js`).
- **Layout (2026-10-09):** no computador o menu é uma LATERAL (ícones de `components/admin-icons.js`, seção ativa em destaque) e o conteúdo ocupa o resto (até 1180 px); no celular o menu volta a ser chips no topo. Barra do topo com o nome da área, o título da seção e a conta (avatar de iniciais `components/initial-avatar.js`, e-mail, Sair). Todas as caixas usam o MESMO cabeçalho (`components/admin-card.js`, `adminCardHeadMarkup`). A Visão geral tem bolinha de status por cartão. Moderadores em duas colunas (cadastro e lista com avatar, "você", "cadastrado por" e data, contador e estado vazio). O menu ESCONDE o que só o dono usa (`ownerOnly` em `ADMIN_SECTIONS`: Moderadores e Antes do evento) pra conta moderadora comum: `features/admin-access.js` descobre se a conta é a dona tentando LISTAR `moderators` (`probe()` do repository), sem repetir e-mail no código; rede fora = mostra tudo; é só conforto, a regra decide.
- **Menu** (`components/admin-nav.js`, `features/admin-nav.js` com `initAdminNav` e `mountAdminNav`, `css/admin.css`): aparece no admin e por cima de `moderacao.html`, `mural-controle.html` e `mural-fotos.html` (cada uma diz a seção em destaque em `data-admin-current` do `<nav id="adminNav">`). NÃO entra nas telas de TV (`mural.html`, `checkin-display.html`) nem em `reset-teste.html` (CSS próprio, e é ferramenta de aparelho de teste: fica só como link em Atalhos).
- **Telão e Fotos embutidos:** os MESMOS módulos das telas próprias, com a opção `embedded` (sem porta de entrada, conta nem título: o casco já fez o login) e devolvendo `{ stop }`. Parâmetros padrão compartilhados: `defaultMuralControlPanelDeps()` (mural-controle e admin), `mountMuralPhotoModeration()` e `createModerationAlbumsRepository()` (mural-fotos e admin). O resumo em palavras do estado do telão é `summarizeControl` (`features/mural-control.js`), usado pelo painel do moderador E pela visão geral (um texto só).
- **Visão geral** (`features/admin-overview.js`, `components/admin-overview.js`, cartões em `features/admin-overview-cards.js`, `defaultAdminOverviewDeps`): cartões independentes (um que falha ou lança só avisa no próprio espaço): `control` (telão: emergência, cena fixada, avisos; escuta o documento + relógio), `rooms` (palestra no ar ou próxima por trilha, só grade), `pending` (perguntas pendentes por trilha com `countWhere({ talkKey, status: "pending" })` a cada 60 s, na palestra que a moderação enxerga: `pickModerationTalk`, agora em `features/moderation-talk.js`), `photos` (fotos do álbum ao vivo + quantas fora do ar, cada metade falha sozinha) e `registered` (`event-stats`, 5 min). O polling com tentativa contínua reusa `pollOpen({ keepAlive: true })` de `features/mural-live-sources.js`. Custo de leitura: ~4 consultas de contagem por minuto SÓ enquanto a Visão geral está aberta.
- **Palestras** (`features/admin-talks.js` regras puras `describeTrackTalks`/`describeRoomLine`/`adminTrackLinks`/`defaultAdminTalksDeps`, `features/admin-talks-section.js`, `components/admin-talks.js`): uma caixa por trilha (cor e sala) com a palestra no ar ou a próxima e botões, SEMPRE em aba nova: Perguntas (`moderacao.html?trilha=`), Quadro da sala (`checkin-display.html?trilha=`) e Pódio do Coding Jam (`moderacao.html?trilha=<id>&palestra=<código>`, só na trilha com concurso). NÃO embute as perguntas: `moderacao.html` PUBLICA o quadro da palestra (`talk-boards`) enquanto está aberta, então cada trilha precisa da sua aba. Os botões vêm do dado (`ADMIN_TRACK_LINKS`).
- **Atalhos** (`features/admin-shortcuts.js`, `components/admin-shortcuts.js`): mural e sorteio em modo telão, só links em aba nova.
- **Antes do evento** (`features/admin-before-event.js`, `components/admin-before-event.js`, dado `ADMIN_BEFORE_EVENT`): (1) limpeza do BANCO = passo a passo e link pro workflow "🧹 Limpar dados de teste" do GitHub (lá moram as travas: modo teste, digitar APAGAR, recusa depois do início; o navegador NÃO apaga esses dados, de propósito, e as regras seguem fechadas); (2) "Limpar este aparelho" em dois toques, com a MESMA função da página `reset-teste.html` (`resetBrowserData` em `features/local-reset.js`, linhas do resultado em `localResetRows`). A confirmação em dois toques é `features/two-tap-confirm.js` (emergência do telão, remover moderador, limpar aparelho).
- **Moderadores** (CRUD, `features/admin-moderators.js`, `components/admin-moderators.js`, regras puras `features/moderator-rules.js`, repository `data/firestore-collection-repository.js` + `window.moderationModeratorsRepository`): lista ao vivo `moderators/<e-mail em minúsculas>` = { email, addedBy, createdAt }; cadastrar (valida e-mail) e remover em dois toques; todo moderador entra com Google. Regras (JÁ publicadas pelo Renato e no repositório): o DONO fixo (`isOwner()`) lista/cria/apaga em `moderators` e `isModerator()` = dono OU e-mail cadastrado (`exists`, 1 leitura extra por checagem de conta cadastrada; o dono não paga). Moderador cadastrado modera tudo, mas só o dono mexe na lista. Testes: `tools/questions/moderators-rules.test.js`.
- **Rodapé do site:** link discreto "Área da equipe" (`footer.team`, EN "Staff area") nas 9 páginas públicas, pro `admin.html` (`rel="nofollow"`).
- **`equipe.html`** virou redirecionamento pra `admin.html#atalhos` (o endereço antigo continua valendo). `admin.html` e `equipe.html` estão em `INTERNAL_PAGES` do `tools/check-meta.js`.
- **Testes de tela:** `admin-nav`, `admin-shell` (casco, sessão, rotas e a página inteira com repositories de mentira, cada seção), `admin-overview` (cada cartão e a falha isolada) e `admin-talks`; `summarizeControl` em `tools/mural/control.test.js`; `keepAlive` em `tools/mural/network.test.js`. O login Google real só o Renato testa (no celular).
- Fontes ao vivo em `data/mural-sources.js` (`album-live` a 45 s e `album` a 10 min; chaves por álbum com intervalo próprio) e bindings novos: `collect` (guarda `live.albums[id]`) e `notifyNew` (FOTO NOVA: a 1ª leitura é a base; a nova vai pra `live.newPhoto` por 2 min e a cena `foto-nova` entra na frente do rodízio no máximo 1 vez a cada 15 s).
  Cenas: `album-ao-vivo` (auto), `album-ao-vivo-2` (polaroide), `album-elotech`, `album-2025`, `album-2025-mosaico`, `album-2025-polaroid` e `foto-nova` (a foto nova GRANDE com as 3 mais recentes ao lado, modelo `feature`, com o selo "Nova foto da galera"). Foto escondida pelo moderador: `ctx.live.hidden[album]` (lista de ids; a fonte e a tela do moderador ainda por fazer).
- **Moderação de fotos (esconder do telão):** Firestore `mural-hidden/<álbum>` = um documento por álbum com `ids` (lista das fotos tiradas do ar; no máximo 500; o mural lê por escuta com login anônimo, só o moderador grava, ninguém lista nem apaga;
  regras em `DevFestIA/firebase/firestore.rules` + `tools/questions/mural-rules.test.js`, 5 casos no emulador, já no `run-rules-tests.sh`). **O Renato precisa COLAR as regras de novo no console do Firebase** (`pbcopy < DevFestIA/firebase/firestore.rules`).
  O mural escuta a lista (fonte `hidden` em `data/mural-sources.js`, `bind.collect: { field: "ids" }`) e a cena de álbum tira essas fotos na hora. Tela do moderador: `mural-fotos.html?album=ao-vivo` (interna, na raiz como as outras;
  login Google como a moderação de perguntas; grade das 60 fotos mais novas, relida a cada 30 s, "Tirar do ar" / "Voltar ao ar" com atualização imediata e volta atrás se o banco recusar; `features/mural-photo-moderation.js`,
  `components/mural-photo-moderation.js`, `pages/mural-fotos.js`, `css/mural-fotos.css`; testes `tools/dom/mural-photo-moderation.dom.test.js`).
- **Operação do Worker (Cloudflare):** `cd DevFestIA/tools/album-proxy`; `npx wrangler login` (uma vez, abre o navegador); `npx wrangler deploy` publica o código (`worker.mjs` + módulos; `wrangler.toml` só tem nome e data); `npx wrangler secret put ALBUMS` troca o segredo INTEIRO (JSON `{ id: link | { url, live } }`, uma linha); `npx wrangler tail` mostra o log ao vivo. Endereço: `https://devfest-album-proxy.gdgcampinas-devfest.workers.dev` (rotas `/albums` e `/albums/<id>`). Plano grátis: 100.000 pedidos por dia.
- **LIGADO (2026-10-08):** `MURAL_CONFIG.albums.proxyUrl` aponta pro Cloudflare Worker `devfest-album-proxy` (conta do GDG, subdomínio `gdgcampinas-devfest`; o segredo `ALBUMS` com os links foi guardado pelo Renato com `wrangler secret put ALBUMS`). Vazio = álbuns desligados e o mural segue com as 16 fotos locais. Para teste, `?albuns=<endereço do intermediário>` na URL; local: `ALBUMS='{...}' node DevFestIA/tools/album-proxy/dev-server.mjs` e `mural.html?albuns=http://localhost:8787`.
- **`<meta name="referrer" content="no-referrer">` no `mural.html`:** sem isso o Google devolve 429 nas fotos quando a página é aberta de `http://localhost` (com a origem `gdgcampinas.github.io` já funcionava). Também evita vazar o endereço do mural.
- **Falhas (todas cobertas por teste):** intermediário fora do ar usa a última lista guardada (`stale`); sem lista guardada as cenas de álbum somem do rodízio e o mural segue; foto que não carrega é trocada na mesma preparação e fica 10 min de castigo; álbum pequeno nunca repete a mesma foto na mesma cena; com a reserva no ar por falta de dado o mural olha de novo a cada `idleRetryMs` (5 s) sem redesenhá-la.
- **Verificado no navegador do app com os 3 álbuns reais** (via intermediário local): colagem do 2025, faixa de retratos do Elotech, polaroide do ao vivo (1 foto de teste ainda). **Falta:** publicar o intermediário (Cloudflare Worker, o Renato cria a conta e faz o deploy), medir o atraso real do álbum ao vivo com fotos novas e colar as regras novas do Firestore.

## Quiz "Monte sua trilha" (sessão 7)

Página `quiz.html` (fora do menu, CTA na seção "Trilhas" da home; sitemap e OG como as demais),
100% estática, sem Firebase. 5 perguntas, cada resposta pesa em uma ou mais trilhas; vence a
soma maior, empate vai pra trilha que vem primeiro em `TRACKS`.
- `data/quiz.js`: `QUIZ_QUESTIONS` e `QUIZ_COPY` via `quizRepository` (pesos por id de trilha; trilha nova entra só ganhando peso).
- `features/quiz-scoring.js` (dual, navegador e Node): `scoreQuiz`, `pickSpread`. Funções puras.
- `components/quiz.js` (markup) e `features/quiz.js` (`initQuiz`, máquina de passos, tudo por parâmetro).
- `features/clipboard.js`: `copyWithFeedback`, único lugar que copia texto (reusado pela Minha agenda).
- Resultado: trilha vencedora (e a segunda, se pontuou). Com `reveal` (DEV ou line-up revelado) sugere 3 palestras espalhadas pelo dia e "Adicionar à minha agenda" (`favoritesRepository.addAll`); em PROD só a trilha e o aviso "será revelado em breve".
- `?trilha=<id>` abre direto o resultado (link de compartilhar/WhatsApp).
- Testes: `node --test DevFestIA/tools/quiz/quiz.test.js` (roda no CI; confere pesos x trilhas, que toda trilha pode vencer, empate e `pickSpread`).

## Perguntas ao vivo, moderação e quadro da sala (sessão 7)

Um fluxo só, da pergunta ao quadro. Regras do jogo (as do banco, espelhadas na tela):
- **Só quem fez check-in NA palestra** pergunta e vota; a pergunta fica ligada à palestra pela chave (`talkKey`).
- **TRAVA DE HORÁRIO (hoje DESLIGADA, pra testar em DEV em qualquer dia): LIGAR ANTES DO EVENTO.** Um interruptor em dois lugares que precisam ficar iguais (um teste confere): `windowEnforced()` em `firestore.rules` (a linha `return false; // TRAVA-DE-HORARIO`) e `enforceWindow` em `data/talk-questions.js`. Ligada:
- **Só do início ao fim da palestra** (limites inclusos): antes, a tela avisa; depois, só leitura. O banco confere pelo relógio do servidor e pelo horário que vem na chave (`talkIsLive` nas regras, duração 40 min = `talkDurationMinutes()`, espelho de `talkMin` do `schedule-builder.js`, com teste que compara). `features/question-window.js` (dual) é o espelho na tela.
- **Até 3 perguntas por pessoa por palestra** (`maxPerPerson`): espaço `<talkKey>#1..#3`; o id do documento tem que ser `<uid>_<entryKey>` (`idMatchesEntry`), senão dava pra furar o limite.
- **O moderador aprova antes de ir ao ar.** `status`: `pending` (nasce assim) -> `approved` (aparece pra plateia, no voto e no quadro) | `rejected` | `answered` (sai do quadro). Só e-mail Google verificado da lista em `isModerator()` (hoje `gdgcampinascontato@gmail.com`) muda o `status`. A plateia NÃO lista perguntas dos outros (lê o quadro `talk-boards`, ver "Leitura barata"); cada pessoa lista só as próprias (`uid == a dela`) e vê o estado de cada uma.
- **Voto:** 1 por pessoa por pergunta aprovada, só na janela, sem desfazer.
- **Tudo em `data/talk-questions.js`:** `enabled`, `maxLength` 280, `maxPerPerson`, `pollMs`, `mineRefreshMs`, `boardPublishMs`, `publishVotes`, `QUESTION_STATUS`. As regras espelham `maxLength`/`maxPerPerson` (testes conferem).

**Leitura barata (sessão 8, sem Blaze, cabe nas 50 mil leituras/dia do Spark):** a plateia e a TV NÃO consultam perguntas nem votos. O moderador (`features/question-moderation.js`) ouve as perguntas por listener (`listen`), conta os votos das aprovadas NO SERVIDOR (`countWhere`, `getCountFromServer`) a cada `boardPublishMs` (60 s) e quando o conjunto de aprovadas muda, e `features/board-publisher.js` (dual, testado com repositories falsos) grava `talk-boards/<talkKey>` (`{ edition, updatedAt, questions: [{ id, text, name, votes? }] }`) SÓ se a ordem mudou. Celular (`features/talk-questions.js`) e TV (`features/board-questions.js`) ouvem esse documento (`onSnapshot`, 1 leitura por regravação, só com o modal/TV aberto). O número de votos NÃO vai pro quadro por padrão (`publishVotes: false`, senão regrava a cada voto e passa a cota: teste de orçamento mostra 39 mil x 207 mil leituras/dia no pior caso); a plateia vê a ordem e "Votar/Votado" (votos guardados no navegador, `myVotesRepository`); só quem já perguntou na palestra relê as próprias perguntas (`myAskedRepository`, a cada `mineRefreshMs` enquanto alguma está pendente). Votos: só o moderador lista/conta (regras). **Consequência: a ordem que a plateia vê só anda com a tela de moderação aberta na palestra.** Repositories: `firestore-repository.js` ganhou `listen` e `countWhere`; `firestore-document-repository.js` (documento único por id) + `talk-boards-repository.js` (plateia) e `moderationBoardsRepository` (moderador). Teste de orçamento e do publicador em `DevFestIA/tools/questions/questions.test.js`.

**Regras do check-in e das avaliações (sessão 8):** `checkins`, `talk-feedback` e `event-feedback` exigem `idMatchesEntry` (id exatamente `<uid>_<chave>`), chave de palestra válida (`validTalkKey`) em check-in e avaliação de palestra, e a chave `event-end` (= `EVENT_FEEDBACK_KEY`, um teste confere) na avaliação do evento: sem isso uma pessoa criava check-ins e avaliações à vontade com chaves inventadas. A avaliação da palestra só passa depois do fim dela quando a trava de horário está ligada (`talkEnded`). Limite conhecido: o login é anônimo (um uid por navegador), então quem insistir ainda fraudaria; a defesa real seria o App Check. Testes: `DevFestIA/tools/questions/feedback-rules.test.js` e o kit `DevFestIA/tools/lib/rules-test-kit.js`, os dois arquivos de regras rodam juntos em `run-rules-tests.sh`.

**Testes de tela (sessão 8, jsdom):** `DevFestIA/tools/dom/*.dom.test.js` testam as features de tela (perguntas da plateia, moderação, quadro da sala, feedback da palestra com o check-in por QR, feedback do evento) em jsdom com repositories falsos (`DevFestIA/tools/lib/fake-question-world.js`), sem Firebase nem emulador. O harness (`DevFestIA/tools/lib/dom-harness.js`) carrega os scripts do site na mesma ordem e escopo global do navegador; as features já recebem tudo por parâmetro (`deps()`, `config`, `now`, `whenReady`), então o teste só injeta substitutos. Única dependência npm do repo: `jsdom`, só em `DevFestIA/tools/package.json` (o site em `docs/` segue sem build). Rodar: `npm ci --prefix DevFestIA/tools && node --test DevFestIA/tools/dom/*.test.js` (roda no CI, passo "Test the screens"). Escrever teste novo: usar `loadSite({ scripts: [...SITE_BASE, ...] })`, `settle()` pra esperar promises, `textOf()` pro texto visível (jsdom não tem `innerText`), e fechar a janela no fim (`test.after(() => window.close())`, senão os `setInterval` seguram o processo).

**Decidido, ainda não implementado (ver handoff "PRÓXIMO TRABALHO"):** fluxo SIMPLES (decisão do Renato, sessão 8; "na vez"/`current` e "devolver" foram feitos e descartados): pergunta (até 3, com check-in) -> moderador aprova/rejeita/reabre/respondida -> votos -> ordem por votos; sem Blaze; plano B sem TV = página Sala ao vivo no celular com QR fixo por sala + tela Palco do moderador.

**Três telas, cada uma com um trabalho**
1. **Modal da palestra no celular** (`components/talk-questions.js`, `features/talk-questions.js`): envia, acompanha o estado das próprias, vota. O QR de check-in (`?checkin=<código>`) agora faz o check-in E abre a própria palestra (`OPEN_TALK_EVENT`, `talk-modal.js`).
2. **Moderação** (`moderacao.html?trilha=<id>`, interna, uma por sala; `components/question-moderation.js`, `features/question-moderation.js`): login Google; fila para aprovar, no ar, respondidas, rejeitadas; ouve as perguntas por listener e publica o quadro da palestra (ver "Leitura barata").
3. **Quadro da sala** (`checkin-display.html?trilha=<id>`, o endereço antigo da tela de QR): TV/tablet, só leitura, sem login. Junta a palestra da sala (título, quem fala, horário, progresso), as perguntas aprovadas (mais votadas primeiro, 6) e os QR (check-in da atual, avaliação da anterior, avaliação do evento). `features/room-board.js` (dual, `resolveRoomBoard`) decide o que mostrar a cada horário; `features/board-questions.js` lê e desenha; `components/room-board.js` é o markup.

**Dois logins separados no mesmo site (`data/firebase-client.js`):** `window.firebaseClient` (plateia, uid anônimo, app padrão) e `window.moderatorClient` (moderador, conta Google, app nomeado "moderator", repositories em `data/moderation-repositories.js`). O Firebase guarda o login por app, então entrar como moderador NÃO troca a identidade da plateia no mesmo navegador (antes trocava e o banco recusava a pergunta, porque o check-in era do uid anônimo antigo). Rede de segurança: se o banco recusar pergunta/voto, `features/talk-questions.js` refaz o check-in do uid atual e tenta de novo uma vez; e `ensureAnonymousUid` sai de qualquer conta não anônima do app da plateia.

**Dados (Firestore):** `talk-questions` (`talkKey`, `uid`, `text`, `name`, `status`) e `talk-question-votes` (`entryKey` = id da pergunta, `talkKey`), via `createFirestoreRepository` (`getWhere`, `update`). `features/question-ranking.js` (dual): `rankQuestions` filtra e ordena por estado. `features/question-slots.js` (dual): primeiro espaço livre.

**Palestra fixada (`?palestra=<código>`, ex.: `0900.ia`)** no quadro da sala e na moderação: fixa aquela palestra em qualquer dia e horário (sem `?demo=`), aberta pra perguntas; código que não é da sala é ignorado e vale o relógio (`pinnedCode`, `findTalkSlotByCode` em `features/room-board.js`, testado). Serve pra testar em DEV sem depender da data.

**Modo ensaio** (`features/rehearsal.js`, `setupRehearsal` em `app.js`): `?ensaio=HH:MM` desloca a grade inteira pra a 1ª palestra começar naquele horário de hoje, liga o modo DEV e mostra a faixa "MODO ENSAIO". Serve pra testar tudo com o banco de verdade em qualquer dia (as regras olham o relógio real e a chave). Todo aparelho do ensaio usa o MESMO horário: os QR do quadro carregam `&ensaio=HH:MM&lineup=1` sozinhos. `?ensaio=0` desliga. Dados de teste saem pelo workflow "Limpar dados de teste" (agora inclui as duas coleções de perguntas).

**Teste de ponta a ponta com o código e as regras de verdade, sem tocar o banco:** `DevFestIA/tools/emulator/start.sh` sobe o Firebase local (Firestore 8085 + Auth 9099); abrir o site em `http://localhost:8080` (audiência, quadro) e `http://127.0.0.1:8080` (moderador) com `?emulador=1` (`docs/js/data/firebase-emulator.js`, só funciona em localhost/127.0.0.1; faixa roxa "EMULADOR"). Cada endereço local é uma origem com login próprio, então dá pra ter pessoas e o moderador ao mesmo tempo em abas diferentes. O login Google do moderador é falso (`?moderador=<e-mail>`, padrão o primeiro da lista). Os dados ficam sob o projeto `devfest-campinas` no emulador (não `demo-devfest`). Combinado com `?ensaio=HH:MM`, testa janela, aprovação, quadro e QR de verdade.

**Como testar (teste primeiro):**
- Regras no emulador do Firestore, sem tocar o banco real: `DevFestIA/tools/questions/run-rules-tests.sh` (Java 21 + Firebase CLI; 21 casos: janela, limites, id trocado, moderador, votos). Cliente em `DevFestIA/tools/lib/firestore-emulator.js` (só `node:`). Palestras de teste com horário relativo a agora. Fora do CI (baixa o emulador); rodar sempre que mexer nas regras.
- Lógica pura no CI: `DevFestIA/tools/questions/questions.test.js`, `DevFestIA/tools/room/*.test.js`.

## Sorteio (sessões 9 e 10, 2026-09-30 a 2026-10-03) — atrás de `devOnly`, ainda não em PROD

**LEIA PRIMEIRO (estado atual, sessão 10):** os parágrafos DATADOS mais abaixo (modo telão, amostra de 24, ausente, QR que muda, 1 ingresso =
1 cadastro, nomes repetidos, papel picado, som, reset por RODADA) descrevem o estado atual e prevalecem sobre o texto original da sessão 9,
logo a seguir, que é o desenho inicial (algumas frases dele ficaram históricas: "link `?checkin=1`" virou `?checkin=<código>`, "modo por
rodadas/único" virou só rodadas com `raffle-state`, o som "plim" virou fanfarra). Coleções do sorteio no Firestore: `raffle-checkins`,
`raffle-entries`, `raffle-draws`, `raffle-session` (código do QR) e `raffle-state` (rodada atual). Interruptores (hoje DESLIGADOS):
`// RAFFLE-CODE` e `// RAFFLE-TICKET` em `firestore.rules` + `requireTicket` em `docs/js/data/raffle-config.js`.

`sorteio.html`: cadastro público (todo mundo) + roleta (só moderador), mesma aba. Elegibilidade REVISADA
(2026-09-30, mesma sessão): o cadastro não pode ficar aberto antes do evento, e a pessoa precisa provar que
está lá — então o cadastro de nome agora EXIGE o check-in do sorteio (abaixo), feito com um QR/link que a
organização só mostra NO dia. O sorteio em si segue da lista inteira de quem se cadastrou (não só quem está
fisicamente na sala na hora do giro — se a pessoa sorteada não estiver lá o MC gira de novo, isso é manual,
sem lógica no site pra isso); "só quem está na sala pode ganhar o prêmio" é regra operacional, explicada na
seção "Regras" da própria aba (`data/raffle-rules.js`, mesmo card com ícone de `info-card.js` do Código de
conduta).

**Dados (Firestore), 3 coleções create-only, mesmo padrão das outras 5 (as 3 entram na lista fixa `PURGEABLE_COLLECTIONS` da limpeza de teste, `purge-plan.js`; todas gravam `edition`, então a limpeza filtra certo):**
- `raffle-checkins`: prova de presença, chave sempre "raffle", igual aos `checkins` de palestra — feito via
  `sorteio.html?checkin=1` (mesma ideia do `?checkin=<código>` de palestra em `features/talk-feedback.js`, só
  que com chave fixa, já que o sorteio não é por palestra). **É isso que trava "só durante o evento, só quem
  está lá"**, não um relógio: sem esse check-in a regra de `raffle-entries` (abaixo) recusa o cadastro.
- `raffle-entries`: um documento por pessoa (`<uid>_raffle`, `RAFFLE_ENTRY_KEY` em `features/raffle-signup.js`),
  `firstName`/`lastName`. Opt-in explícito e separado do check-in (a pessoa concorda que o nome pode ser
  sorteado e exibido na tela); a regra exige `exists()` no `raffle-checkins` da mesma pessoa. `allow list` só
  pro moderador — ninguém vê a lista de nomes antes da hora.
- `raffle-draws`: um documento por prêmio sorteado (com `status` winner/absent, ver "Ausente"). **O id do documento É o id do cadastro sorteado + `_draw`**
  (não `<uid do moderador>_<nº do prêmio>`): isso é o que trava a mesma pessoa nunca ser sorteada 2x — o
  `create` de um documento que já existe é recusado pela regra (mesmo truque de dedupe dos `checkins`), não uma
  checagem no cliente. Isso também cobre 2 telas de moderador girando ao mesmo tempo. Campos: `entryId`, `name`
  (denormalizado, pra não precisar de leitura extra), `prize`. Só moderador cria/lê/lista.

**Roleta (`features/raffle-draw.js` + `components/raffle-wheel.js`):** login reaproveitado de
`window.moderatorClient` — **login e mensagem de erro do Google foram extraídos** de
`features/question-moderation.js`/`components/question-moderation.js` pra `features/moderator-login.js` +
`components/moderator-login.js` (`moderatorSignInMarkup`/`moderatorAccountMarkup`, `signInErrorMessage`), os
dois consomem o compartilhado agora — zero duplicação entre moderação de perguntas e sorteio. `entries`/`draws`
chegam por `listen()` (pool ao vivo: alguém pode se cadastrar durante o evento e já entra no sorteio sem
recarregar a tela). Só existe o modo **por rodadas** (várias rodadas, sem repetir ganhador; o antigo "sorteio único" foi removido a pedido do Renato, 2026-10-01, junto com o seletor e as chaves `raffle.mode*` do EN). Som: sintetizado (Web Audio,
`raffleTick`/`raffleChime`), sem depender de arquivo externo — trocar por um efeito de verdade é só mexer
nessas duas funções. `createRaffleSpinTimer()` isola o tempo do giro (4.2 s + tiques) pra testar sem esperar.

**Giro/rótulos (correção 2026-09-30, faltava no 1º corte):** a roda agora GIRA de verdade —
`wheelDeg`/`spinCount` em `features/raffle-draw.js`, `spin()` calcula o ângulo pelo índice do sorteado
dentro de `remaining` (mesma matemática do protótipo: `seg = 360/tamanho`, `centro = índice*seg + seg/2`,
`ângulo = voltas fechadas + (360 - centro)`, sempre crescente pra nunca "voltar"), `.raffle-wheel` tem
`transition:transform 4200ms` e ganha `style="transform:rotate(...)"` no markup (`raffle-wheel.js`). Cada
pessoa vira um `.raffle-wheel-label` (primeiro nome, mesmo truque CSS de texto radial de sempre: linha de
altura 0 presa no centro, rodada até o meio da fatia, texto alinhado na ponta externa) — são filhos do
próprio `.raffle-wheel`, então giram junto sem cálculo à parte. Roda também ficou bem maior
(`min(88vw,460px)`, era 280px) pra caber os nomes. `raffleWheelMarkup`/`raffleWheelReadyMarkup` agora
recebem `remaining` (o array, não só a contagem) pra desenhar os rótulos.

**2 bugs achados pelo Renato no teste seguinte, os dois corrigidos:**
- **Não animava no aparelho dele:** a regra global de "Reduzir movimento" (topo do `styles.css`, liga sozinha
  quando o sistema operacional pede) zera TODA `transition-duration` do site — inclusive o giro de 4.2s da
  roleta, que virava um salto instantâneo. `.raffle-wheel` ganhou `transition-duration:4200ms !important`
  fora da media query: `!important` + seletor de classe bate o `!important` do seletor universal por
  especificidade, então o giro ignora a preferência de movimento reduzido de propósito — mesma exceção que
  a galáxia do hero já tem (ela gira mais devagar, mas nunca para): o giro É o recurso, não é decoração.
- **Metade dos nomes de cabeça pra baixo:** o truque de rótulo radial (linha de 0 de altura rodada até o
  meio da fatia) deixa o texto invertido sempre que o ângulo cai entre 90° e 270° (a metade esquerda do
  círculo) — rotacionar 180° só a posição não resolve, precisa rotacionar só o TEXTO de volta.
  `raffleWheelLabelsMarkup` agora detecta essa faixa e aplica `transform:rotate(180deg)` só no `<span>`
  interno (a posição do rótulo, herdada do container, não muda) pra ele ficar legível dos dois lados.

**Roda ainda não animava de verdade (achado por Renato depois da sessão 9, corrigido 2026-10-01):** o
`spin()` calculava o `wheelDeg` final e chamava `drawReady()` antes de qualquer outra coisa — mas
`drawReady()`/`draw()` fazem `rootEl.innerHTML = raffleWheelMarkup(...)`, ou seja, **recriam o elemento
`.raffle-wheel` do zero** já com o ângulo final no HTML. `transition:transform` do CSS só anima uma
mudança de estilo num elemento que já existia na tela; um elemento recém-criado nasce direto no estado
final, sem "antes" pra animar a partir dele — por isso só o texto do botão ("Girando…") mudava e a roda
ficava parada. Corrigido separando as duas coisas: `spin()` primeiro chama `drawReady()` ainda com o
ângulo ANTIGO (o elemento nasce parado, pronto pra animar), e só depois, num frame seguinte
(`raf`, injetável, `requestAnimationFrame` por padrão — mesmo padrão de injeção de `spinTimer`/`audio`),
`applyWheelRotation(rootEl, wheelDeg)` muta o `style.transform` do elemento QUE JÁ ESTÁ NA TELA
diretamente (sem recriar o HTML) — aí sim o navegador tem um "antes" e "depois" no mesmo elemento pra
rodar a transição de 4.2s. Teste jsdom `girar de verdade roda o disco...` ganhou `raf: fn => fn()`
(síncrono, mesmo padrão de `spinTimer`/`audio` fake) pra continuar determinístico. Confirmado ao vivo no
navegador (`?lineup=1`, lista de teste do Time): a roda gira visivelmente, para na fatia certa, 2 giros
seguidos funcionam. `docs/sorteio.html` subiu `raffle-draw.js?v=5`.

**Ponteiro desalinhava do ganhador depois de revelar (achado por Renato logo em seguida, corrigido
2026-10-01):** assim que o sorteio grava (`raffle-draws`), o vencedor sai do `pool()` — e o próximo
re-render desenhava a roda com uma fatia a MENOS. O `wheelDeg` já tinha sido calculado pro índice do
vencedor NA ARRUMAÇÃO DE ANTES (N fatias); a roda redesenhada (N-1 fatias, todo mundo reposicionado)
mantinha o mesmo ângulo, então o ponteiro passava a apontar pra outra pessoa (a que agora ocupa aquele
ângulo na roda menor) — exatamente o que o print do Renato mostrava: "Ganhador Gustavo Costa" com a seta
em cima de "João". Corrigido travando quem a roda DESENHA (`displayEntries`, novo estado) separado de quem
PODE ser sorteado (`pool()`, ao vivo): `displayEntries` só é atualizado (a) no início de cada `spin()`
(a mesma lista `remaining` usada pra calcular o ângulo) e (b) pelos listeners de `entries`/`draws`
QUANDO a tela está ociosa (`refreshDisplayWhenIdle()`: sem giro em andamento, sem vencedor exibido) — assim
gente nova cadastrada aparece antes do próximo giro, mas nada muda a arrumação no meio de um giro ou
enquanto o vencedor ainda está na tela. `drawReady()` passa `displayEntries` pro markup da roda e usa o
`pool()` ao vivo só pra decidir se o botão pode girar (`canSpin`)/contagem. Teste jsdom novo ("depois de
revelar o ganhador, a roda continua com as MESMAS fatias do giro") trava a regressão. Confirmado ao vivo
(lista de teste do Time, 22 pessoas): 2 giros seguidos, ponteiro sempre no nome certo, vencedor anterior
sai só no giro seguinte. `docs/sorteio.html` subiu `raffle-draw.js?v=6`.

**Roda ficava azul, uma fatia só, com erro de carregar (achado por Renato testando contra o Firebase real
sem as regras do sorteio publicadas ainda, corrigido 2026-10-01):** o `refreshDisplayWhenIdle()` (função
acima) só era chamado no callback de SUCESSO de cada listener. Contra o banco real sem regra publicada, só
o callback de ERRO roda — `displayEntries` nunca era preenchido, mesmo com `devSeed` (lista do Time) pronta
e `poolCount` correto (22, lido de `activeEntries()`, que não depende de `displayEntries`): por isso o
aviso mostrava "22 pessoas cadastradas" mas a roda desenhava uma fatia só (`Math.max(0,1)`), tudo azul.
Corrigido chamando `refreshDisplayWhenIdle()` nos dois callbacks (sucesso E erro) dos dois listeners
(`entries`/`draws`) em `startWatching()`. Teste jsdom novo ("erro ao carregar... não trava a roda vazia em
modo DEV") reproduz com os dois repositories falhando e `devSeed` de 2 pessoas, confere que as 2 fatias
aparecem mesmo com o aviso de erro em cima. Confirmado ao vivo contra o cenário exato do print do Renato
(login OK, `permission-denied` nos dois repositories, DEV com a lista do Time): a roda agora desenha as 22
fatias em vez de ficar uma só, azul. `docs/sorteio.html` subiu `raffle-draw.js?v=7`.

**Linha divisória entre as fatias (pedido do Renato, 2026-10-01):** com só 4 cores girando (`RAFFLE_WHEEL_COLORS`)
e a contagem de pessoas variando a cada rodada (gente sai do pool ao ser sorteada), 2 fatias vizinhas da
mesma cor sem nada entre elas se fundiam numa faixa visual só — difícil ver de relance onde uma fatia
termina e a outra começa, ainda mais com nome girado (texto radial). Conferido também que o ângulo em si
SEMPRE bateu certo (script no console: ler `wheel.style.transform`, calcular o índice sob o ponteiro a
partir do ângulo e comparar com `.raffle-winner-name` — bateu nos 2 giros testados), então não era bug de
cálculo, só falta de fronteira visível. `raffleWheelGradient` (`components/raffle-wheel.js`) agora insere
uma linha fina cor do fundo do site (`var(--bg)`, `RAFFLE_WHEEL_DIVIDER`) em cada borda entre fatias
(`RAFFLE_WHEEL_DIVIDER_DEG = 1.6`, sempre em graus — mesma largura visual em qualquer contagem — nunca mais
que 30% de uma fatia bem pequena, pra nunca comer a cor toda dela). `docs/sorteio.html` subiu
`raffle-wheel.js?v=5`.

**Nomes 90° fora das fatias (causa raiz das queixas "nome não está na fatia", "ganhador não está sob a seta" e
"nomes descentralizados", corrigido 2026-10-01):** `.raffle-wheel-label` é uma linha que aponta pras 3h com
`rotate(0)`, mas o `conic-gradient` (cores) começa às 12h. O rótulo era girado por `center` (graus a partir
das 12h) sem descontar esses 90°, então todo nome ficava deslocado 90° da própria cor (meia fatia com 22
pessoas, por isso os nomes cruzavam as linhas); o ângulo do sorteio sempre esteve certo (vem do gradiente),
mas o nome do ganhador só aparecia a 90° da seta. `raffleWheelLabelsMarkup` agora usa `rotate(center - 90)`
e `flip` (texto de ponta-cabeça) quando `center` está entre 180° e 360°. A linha divisória também tinha um
vão de meio grau por fronteira (o navegador borrava o trecho em degradê); agora cada fatia é cor + linha no
fim, sem vão. Teste jsdom novo trava a rotação dos rótulos; conferido ao vivo: nome do ganhador escrito na
fatia sob a seta. `raffle-wheel.js?v=6`.

**Modo telão, roda com amostra, contador e chegadas (Fase 1 do plano de fechamento, 2026-10-01):**
- **Amostra (`features/raffle-pool.js`, dual, `DevFestIA/tools/raffle/raffle-pool.test.js`):** a roda nunca tem mais de `RAFFLE_WHEEL_MAX_SLICES` (24) fatias; com ~1.000 cadastros 1.000 fatias viram borrão (medido). O sorteio sai SEMPRE da lista inteira (`pickRaffleWinner`), e `buildSpinWheel` monta a roda do giro com o sorteado + 23 outras ao acaso, em ordem embaralhada (cai numa fatia aleatória). Parada, a roda mostra até 24 pessoas em ordem de chegada; acima disso, as 24 mais recentes (`idleWheelEntries`), então continua "enchendo" com quem acaba de entrar. `raffleDisplayName` é a ÚNICA fonte do nome da fatia e da faixa de chegadas (nome + último sobrenome).
- **Tempo do ganhador (`revealHoldMs`, 25 s):** depois do sorteio a roda fica parada sob o ponteiro (o MC anuncia); passado o tempo, `releaseReveal` renova a roda (já sem o ganhador, com quem chegou no meio), zera o ângulo e some o cartão do ganhador, porque com a roda renovada a seta já não aponta pra ele (o histórico segue em "Já sorteados"). Um novo giro cancela o tempo (`holdToken`). O giro agora soma `6 voltas + resto` a partir do ângulo atual (`current`), então todo giro dura e gira igual (antes crescia por `spinCount * 2160`).
- **Bug achado no teste ao vivo: o giro dependia de `requestAnimationFrame`,** que NÃO dispara com a aba oculta/minimizada: o ângulo final nunca era aplicado e o sorteio era revelado com a roda parada (nome do ganhador != fatia sob a seta). `applyWheelRotation` agora força o reflow (`getBoundingClientRect()`) e aplica na hora; o parâmetro `raf` saiu.
- **Modo telão (`setTelao` em `features/raffle-draw.js`, CSS `.raffle-telao` em `styles.css`):** botão "Modo telão" (ou `sorteio.html?telao=1`, abre já em telão, inclusive na tela de login) transforma a própria `.raffle-mod` numa tela cheia (`position:fixed`, `body.raffle-telao-open`): roda grande (`--raffle-wheel-size: min(82vh,56vw)`, fontes por `vmin`), contador enorme ao vivo (`raffleCounterMarkup`), faixa "Acabaram de entrar" com os 4 últimos nomes (o recém-chegado ganha animação, só depois da 1ª lista: `seenArrivalIds`), QR maior (320 px, reduzido por CSS à altura da tela) e ganhadores. Pede tela cheia do navegador (`fullscreen` injetável, `defaultFullscreen`); Esc ou sair da tela cheia saem do telão. Pensado pro notebook no HDMI do telão do palco; o moderador entra com Google no próprio notebook. A roda, o ponteiro e o botão escalam pela variável `--raffle-wheel-size`.
- Testes: 9 de regras puras + 8 de tela novos (amostra, contador, chegadas, tempo do ganhador, velocidade constante, telão, `?telao=1`).

**QR que muda a cada ~60 s (Fase 3, 2026-10-01):** o QR do sorteio agora é `sorteio.html?checkin=<código>` e o código vira a cada minuto (`features/raffle-session.js`, dual, testado em `DevFestIA/tools/raffle/`: `generateRaffleCode` com `crypto.getRandomValues`, alfabeto sem 0/O/1/I/L, 8 caracteres). A roleta (moderador logado, QR ou telão na tela) grava o código atual e o anterior em `raffle-session/current` (`moderationRaffleSessionRepository`, documento único) e desenha o QR sem redesenhar a roleta (não corta o giro); esconder o QR, sair da conta ou fechar para a virada. As regras (`raffleCodeOk`) só aceitam o check-in `raffle-checkins` com `code` igual ao atual OU ao anterior (quem escaneou na virada): uma foto do QR mandada no WhatsApp deixa de valer em 1 a 2 minutos. **`raffle-session` NUNCA é lido pela plateia** (só moderador lê e grava; se ela lesse, buscaria o código no banco e furaria o QR); `get()` dentro da regra funciona mesmo assim. **INTERRUPTOR:** `raffleRequiresCode()` em `firestore.rules` (linha `return false; // RAFFLE-CODE`). Desligado (hoje): o check-in aceita qualquer `code` (ou nenhum), então o link antigo `?checkin=1`, scripts de teste e demonstrações continuam funcionando. **LIGAR (`true`) antes do evento** e publicar as regras: aí o QR impresso/antigo e `?checkin=1` deixam de valer (o QR vive só na tela da organização). Quem escaneia: `features/raffle-signup.js` manda o `code`; "permission-denied" no check-in = já existia (o próprio documento confirma via `has`) ou o código expirou (mensagem "Esse QR expirou, escaneie de novo o QR que está no telão"); sem internet tem mensagem própria. Testes de regra no emulador em `DevFestIA/tools/questions/raffle-rules.test.js` (runner `run-rules-tests.sh` roda também com o interruptor ligado).

**1 ingresso = 1 cadastro (Fase 3, 2026-10-01; decisão do Renato: exigir o e-mail do ingresso do Sympla):** `data/raffle-config.js` (`RAFFLE_CONFIG.requireTicket`, via `raffleConfigRepository`) espelha `raffleRequiresTicket()` nas regras (linha `return false; // RAFFLE-TICKET`; um teste em `questions.test.js`, que roda no CI, confere que os dois são iguais). Ligado: o formulário pede o e-mail do ingresso, `features/raffle-signup.js` confere a inscrição (`registrationsRepository.get(registrationKey(edição, e-mail))`, a mesma chave do cartão "Eu vou!") e grava o cadastro com `addWithId(chave)` (novo método do `createFirestoreRepository`; `add` passou a usar ele): o id do documento é a chave da inscrição, então o mesmo e-mail em 2 aparelhos cai no mesmo documento e o segundo é recusado; o e-mail nunca vai pro banco (só o hash, que já é o id). As regras (`raffleEntryIdOk`) exigem id `^[0-9]{4}_[0-9a-f]{64}$`, prefixo = edição do documento e `exists(registrations/<id>)`, além do check-in do sorteio. Desligado (hoje): um cadastro por aparelho, `<uid>_raffle`, como sempre. `permission-denied` no cadastro por ingresso = ingresso já cadastrado (a inscrição foi conferida antes): a tela mostra "Você está participando" com o aviso. A regra "Um ingresso, um cadastro" (`requiresTicket` em `data/raffle-rules.js`) só aparece com o interruptor ligado. Limites honestos: quem souber o e-mail de outro inscrito consegue cadastrá-lo (o MC confere o ingresso no palco); quem compra ingresso na hora espera o job do Sympla (até 10 min); 2 ingressos com 2 e-mails = 2 cadastros (permitido). Sem nomes iguais excluídos: com o ingresso, homônimos de verdade são pessoas diferentes (só aviso, ver abaixo).

**Resetar = nova RODADA, sem apagar nem baixar nada (pedido do Renato, 2026-10-03):** "Resetar sorteios" recomeça o sorteio do zero com os cadastros de agora: TODOS os sorteados e ausentes voltam pra roleta, o prêmio volta ao 1 e "Já sorteados" começa vazio. Nada é apagado e nenhum arquivo é baixado (a 1ª versão apagava e baixava um CSV; o Renato corrigiu o conceito e ela foi desfeita). Como cada sorteio é um documento create-only de id `<cadastro>_draw`, o reset abre a próxima **rodada**: `raffle-state/current` = `{ edition, round, updatedAt }` (`moderationRaffleStateRepository`, só o moderador lê/grava). Só os sorteios da rodada ATUAL contam (`drawsOfRound` em `features/raffle-rounds.js`, dual, testado em Node); os das anteriores continuam no banco, só deixam de valer. Sorteio antigo, sem `round`, é da rodada 1. O id leva a rodada (`raffleDrawDocId`: rodada 1 = `<cadastro>_draw`, depois `<cadastro>_r<N>_draw`), então a mesma pessoa não sai 2x na mesma rodada e pode sair de novo na seguinte; o documento do sorteio ganhou o campo `round` e as regras exigem que ele seja a rodada atual (`raffleCurrentRound()`): uma tela esquecida em rodada velha é recusada. **Regras do estado:** só o moderador; o 1º documento é sempre a rodada 2 (a 1 é implícita); depois só anda de 1 em 1 (nunca volta, repete ou pula); sem delete. `raffle-draws` segue sem delete. Tela: botão na tela normal (some no telão, inclusive a caixa), só aparece quando há sorteio na rodada; confirmação INLINE exigindo a palavra `RAFFLE_CONFIG.resetWord` ("RESETAR", qualquer caixa). `resetDraws()` grava a rodada seguinte e `applyRound()` zera a tela; se o banco recusar, mostra o erro na caixa e não muda nada. Outra tela do moderador (ou outra aba) acompanha sozinha pelo listener do estado. Enquanto a rodada não é conhecida o botão de girar espera (`stateLoaded`); se a leitura da rodada falhar (regras não publicadas) mostra o aviso e não trava. Cadastros e check-ins nunca são tocados. A limpeza de dados de teste (`purge-plan.js`) agora também cobre `raffle-session` e `raffle-state`. **PRECISA PUBLICAR AS REGRAS DE NOVO** (`pbcopy < DevFestIA/firebase/firestore.rules`): sem elas o sorteio real é recusado (o sorteio passa a mandar `round`). Testes: regras no emulador (estado só do moderador e de 1 em 1, sorteio só na rodada atual, id por rodada, mesma pessoa em outra rodada, nada se apaga), 14 de tela e 3 de Node.

**Som de festa na revelação (pedido do Renato, 2026-10-03; "mais festa"):** a fanfarra de 3 notas ("plim") virou uma fanfarra original de ~1,5 s em dó maior, tocando junto do papel picado: subida rápida em "8 bits", motivo de comemoração, acorde final aberto e faíscas agudas em cascata. Continua sintetizada (Web Audio): sem arquivo, sem direitos autorais, offline. Separado em dado e tocador: `data/raffle-sound.js` (só as notas `{ at, freq, dur, type, gain }` via `raffleSoundRepository`; o tique da roda também) e `features/raffle-sound.js` (dual: `playTones`/`playRaffleTick`/`playRaffleFanfare`, `soundDuration`; o AudioContext é injetado). Botão **"Som: ligado/desligado"** nos controles (`aria-pressed`, estado `muted`; mudo nem cria o AudioContext). Não toca no "Ausente". Testes: `DevFestIA/tools/raffle/raffle-sound.test.js` (volume somado das notas simultâneas < 0,35 pra não estourar o som do telão, duração, acorde) e de tela. **No dia:** o som sai pelo notebook; no HDMI o áudio só vai pro telão se o notebook estiver configurado pra isso, testar no ensaio e combinar o volume.

**Papel picado na revelação do ganhador (pedido do Renato, 2026-10-03):** quando o sorteio é gravado e o cartão do ganhador aparece, `celebrate()` (`features/raffle-draw.js`) dispara `confetti.fire({ origin, force })`: uma EXPLOSÃO em leque saindo do cartão do ganhador + uma CHUVA caindo do topo (largada escalonada), pedaços retangulares nas 4 cores da marca (lidas de `--google-*`, com reserva na config), girando, "virando" (escala em Y) e esmaecendo, ~4 s. Três peças, cada uma com um trabalho: `data/raffle-confetti.js` (só números e cores: quantidades, física, tamanhos, via `raffleConfettiRepository`), `features/confetti-engine.js` (DUAL, puro: `createConfettiBatch`/`stepConfetti`/`confettiAlpha`, sorteador injetado, testado em Node com semente em `DevFestIA/tools/raffle/confetti-engine.test.js`) e `features/confetti.js` (`createConfetti`: canvas `.raffle-confetti` fixo, sem clique, `z-index:2500` acima do telão; só existe durante a animação; janela, relógio, `requestFrame`, sorteador, paleta e `reducedMotion` injetáveis; testado em jsdom). Respeita "Reduzir movimento" fora do telão; no modo telão dispara sempre (`force`). Não dispara no "Ausente" nem quando o banco recusa o sorteio. Qualquer falha de canvas é engolida (o enfeite some, o sorteio segue). `raffle-draw.js` recebe `confetti` por parâmetro (spy nos testes). Quadro perdido não vira salto (dt limitado a 50 ms): em aba lenta a animação só dura mais. Dá pra variar a intensidade por prêmio mexendo só na config/`fire` (não feito: o "prêmio principal" ainda não foi definido).

**Telão em tela larga e baixa (achado pelo Renato, 2026-10-01):** com a roda em 82% da altura o cartão do ganhador (nome + "Ausente, sortear outro") ficava cortado embaixo. A roda do telão agora é `min(68vh,56vw)` (o resto é reservado pro cartão), a faixa de chegadas mostra 3 nomes com altura até 900px, o QR escala por `24vh` e "Já sorteados" mostra o mais recente em cima. Conferido em 1500x620 (tudo inteiro na tela).

**Telão em 3 colunas (pedido do Renato, 2026-10-01):** a lista "Já sorteados" saiu do painel da direita e virou um filho próprio do `.raffle-layout` (`.raffle-drawn`); no telão o grid tem 3 colunas (`grid-template-areas: "drawn stage side"`): sorteados à esquerda da roda (o mais recente em cima, ausentes riscados), roda e cartão do ganhador no centro (`--raffle-wheel-size: min(68vh,44vw)`), contador, chegadas e QR à direita. Fora do telão a lista continua no fim da tela. Em tela vertical (`max-aspect-ratio:1/1`) vira uma coluna: roda, painel, sorteados. Conferido em 1700x700. A lista de sorteados agora vem em ordem INVERTIDA do markup (mais recente primeiro, em qualquer modo) e, no telão, rola (`overflow-y:auto`, altura = a da coluna): antes era `column-reverse` com `overflow:hidden` e o primeiro sorteado ficava inacessível. Conferido com 16 sorteios (rolando até o nº 1).

**Aviso de nomes repetidos (Fase 3, 2026-10-01):** `findRepeatedNames` (`features/raffle-pool.js`, compara sem acento/maiúscula/espaços extras) e `raffleRepeatedNamesMarkup` mostram ao moderador "N nomes repetidos na lista: Fulano (2)... Se um deles ganhar, confira o ingresso no palco". É SÓ aviso, ninguém sai da roleta (com 1 ingresso = 1 cadastro, homônimos de verdade são pessoas diferentes; excluir por nome puniria "João Silva"). Some no modo telão.

**"Ausente, sortear outro" (Fase 3, 2026-10-01; decisão do Renato: o ausente SAI DE VEZ):** cada sorteio em `raffle-draws` ganhou `status` (`winner` na criação, `RAFFLE_DRAW_STATUS`); o moderador só pode mudar `winner` para `absent` (regras: `allow update` só do campo `status`; docs antigos sem `status` contam como winner). Ausente não gasta o número do prêmio (`prize = sorteios não ausentes + 1`) mas continua com o documento, então a pessoa NÃO volta pra roleta. Botão "Ausente, sortear outro" no cartão do ganhador e "Ausente" em cada item de "Já sorteados" (serve depois que o cartão some); ausente aparece riscado e não conta em "Já sorteados". Em DEV (lista de teste) vale em memória.

**Texto da fatia (pedido do Renato, 2026-10-01):** nome + ÚLTIMO sobrenome (hoje `raffleDisplayName` em `features/raffle-pool.js`, a única fonte; "Henrique Ferreira Rodrigues da Silva" vira "Henrique Silva"), pra caber na fatia; o nome completo segue no bloco do ganhador. `raffle-wheel.js?v=7`.

**Escala (medido 2026-10-01, evento esperado ~1.000 pessoas):** com 1.000 cadastros a roda vira um borrão ilegível (1.000 fatias de 0,36° e 1.000 rótulos), embora o desenho leve só ~4 ms por atualização e o Firestore caiba no plano Spark (~1.000 leituras na abertura + 1 por cadastro novo; ~2.000 escritas de 20 mil/dia). RESOLVIDO na Fase 1 (amostra de 24 + sorteio da lista inteira, ver acima). Medido depois, com a roda de 24 fatias e o modo telão ligado: 1.000 cadastros = ~1 ms pra carregar a lista, 5.000 = ~1 ms; ~0,3-0,4 ms por cadastro novo chegando; DOM fixo em ~305 nós (antes da amostra eram ~2.300 só com 1.000). Limite do que dá pra medir sem o moderador: a leitura REAL do Firestore só lista pra conta de moderador (Google), então o teste de carga real é feito pelo Renato abrindo a roleta; criar centenas de logins anônimos de teste também bate no limite de contas anônimas por IP do Firebase (cerca de 100/hora).

**`qrcodejs` carrega sob demanda, não mais fixo no `<head>`:** carregar essa lib externa sempre, em toda
visita à aba, combinado com a reescrita de documento do `/DEV/` (`document.write`, ver "Site nav"), fazia o
navegador navegar pra `gdgcampinas.github.io/sorteio.html` (raiz, sem o repo) em vez de ficar na página —
bug reproduzido e confirmado ao vivo. `loadQrcodejs()` em `features/raffle-draw.js` injeta o `<script>` só
quando o moderador clica em "Mostrar QR do sorteio" (promise única, reusada; erro de rede não quebra nada,
só o botão continua lá pra tentar de novo).

**Check-in do sorteio (revisão no mesmo dia):** `raffle-entries` agora exige `exists()` num
`raffle-checkins/<uid>_raffle`, feito por `sorteio.html?checkin=1` (mesma ideia do `?checkin=<código>` de
palestra, chave fixa, sem código por palestra). É a regra do Firestore que trava "só durante o evento, só
quem está lá", não um relógio — o `?checkin=1` só existe de verdade quando alguém escaneia o QR que a
organização mostra NO dia. Seção "Regras" na aba (`data/raffle-rules.js`, mesmo card com ícone do Código de
conduta) explica isso e que "só quem está na sala ganha o prêmio" é operacional (MC redesenha se ausente).

**QR ao vivo, sem ferramenta externa:** botão "Mostrar QR do sorteio" na Área da organização desenha o QR
na hora com `qrcodejs` (mesma lib do quadro da sala, `checkin-display.js`), apontando pra
`raffleCheckinUrl(location.href, código)` (agora em `features/raffle-session.js`: a própria página, só com `?checkin=<código>`, limpa qualquer outro parâmetro)
— funciona em DEV e continua funcionando sozinho quando a aba sair do `devOnly`.

**Lista de teste (Time) só em DEV, sem gravar nada:** `buildRaffleDevSeed(team)` (dual, só transforma
array) vira o pool da roleta QUANDO `entries` está vazio; `pages/sorteio.js` só passa isso quando `reveal`
é true (fora do DEV, `devSeed: []`, a feature nem sabe que `team.js` existe). Sorteios com a lista de teste
ficam em `devDraws`, só na memória da aba — nunca tentam escrever no Firestore (os ids "dev_N" não batem
com nenhum `raffle-entries` de verdade, então nem adiantaria). Assim que a 1ª pessoa de verdade se
cadastra, `entries.length > 0` e a lista real assume sozinha, sem recarregar a página.

**Erro de carregar não esconde a roleta:** antes, `listen()` falhar (ex.: regras ainda não publicadas)
trocava a tela toda por uma mensagem. Agora `entriesError`/`drawsError` (dois estados separados, pra um não
apagar o erro do outro) só viram um aviso pequeno por cima; a roleta (com a lista de teste ou vazia) sempre
aparece. Testado contra o Firebase real (projeto de produção) sem as regras publicadas: erro aparece,
roleta com a lista de teste do Time continua girando embaixo, nada quebra.

**`.form-error` (antes `.talk-feedback-error`):** classe renomeada — é o aviso de erro genérico de qualquer
formulário do site (`showFormError` em `features/talk-feedback.js`, já reusado por palestra/evento/sorteio),
não só de palestra. Mesma regra de sempre: renomear = `?v=` de tudo que usa sobe junto.

**Ainda só em DEV (`devOnly` no nav + `renderOrConstruction` na página, ver "Site nav"):** falta decidir com o
Renato quando abrir pro público, e como o PDF/link de doação ou lista de prêmios entra (se entrar). Testes: tela
(`DevFestIA/tools/dom/raffle-*.dom.test.js` e `confetti.dom.test.js`, jsdom com repositories falsos), puros em `DevFestIA/tools/raffle/` e
regras no emulador em `DevFestIA/tools/questions/raffle-rules.test.js` (o gap antigo foi fechado na sessão 10).

## Internacionalização (sessão 7): PT padrão, EN pronto

Idioma por `?lang=en|pt` (gravado em localStorage; sem detecção automática do navegador) e seletor "PT | EN" nas ações do cabeçalho
(`components/language-switcher.js`, só aparece com mais de um idioma cadastrado). Trocar de idioma recarrega a página.
**Português é o padrão e mora no próprio código**: cada texto é `t("chave", "Texto em português")`; só os OUTROS idiomas têm dicionário,
então idioma novo = uma linha em `data/i18n/languages.js` + um arquivo `data/i18n/<id>.js` (ES/FR entram assim, sem mexer em código).
- `features/i18n-core.js` (dual, testado em Node): `createI18n` (idioma, `t`, `tn` plural via `chave.one`/`chave.other`, `tt`, `{marcadores}`), `localizeStrings`.
- `features/i18n.js` (navegador): globais `i18n`, `t`, `tn`, `tt`; `applyStaticTranslations` (HTML com `data-i18n="chave"` e `data-i18n-attrs="atributo:chave"`, o PT continua escrito no HTML), `languageHref`.
- Dicionário: `{ strings: { chave: texto }, texts: { "texto PT": texto } }`. `strings` = chaves de `t()/tn()`; `texts` = **dados** (trilhas, ingressos, banners da grade, sobre, estatísticas, guias de instalação, quiz, rodapé...) traduzidos por igualdade de texto em `LOCALIZED_DATASETS` (`app.js`, lista de funções), uma vez no `initShell`, no lugar: quem consome o dado não sabe de idioma. Dado novo que aparece na tela entra nessa lista.
- Datas/moeda seguem `i18n.locale`; horários da grade sempre em 24h; códigos curtos (QR, `?agenda=`) usam `CODE_LOCALE = "pt-BR"` pra nunca mudarem com o idioma.
- **Conferidor no CI:** `node DevFestIA/tools/i18n/check-i18n.js` (toda chave usada existe em todo idioma, sem chave sobrando, mesmos `{marcadores}`, `t()` só com chave literal, todo texto de tela dos dados traduzido; `KEEP_AS_IS`/`SKIP_KEYS` no script). Testes do núcleo: `DevFestIA/tools/i18n/i18n.test.js`.
- **Escopo do EN (v1):** casca de todas as páginas (cabeçalho, menu, rodapé, faixa, status ao vivo, PWA), Principal, Grade, Ingressos, quiz, check-in/avaliação/perguntas/Minhas palestras/cartão. **Continuam em PT** (conteúdo do line-up e páginas que ainda não foram traduzidas): títulos, descrições, palestrantes e tags das palestras, time, patrocinadores, depoimentos, Código de Conduta e o corpo de Palestrantes/Time/Patrocínio, e as ferramentas internas (`checkin-display`, `moderacao`, `reset-teste`). O texto dos metadados de compartilhamento (OG/Twitter) segue em PT (robôs não rodam JS).

## Cartão pessoal "Eu vou!" (compartilhamento)

Zero backend — `features/share-card.js`
desenha um cartão 1080×1350 (formato feed/stories) num `<canvas>`
client-side: nome do evento, data (`eventDateLabel()` de `agenda.js`,
mesma função do header/ticker, nunca recalculada aqui), cidade, nome da
pessoa opcional ("Eu vou!"/"‹nome› vai!") e a legenda das 4 trilhas.
Cores e fontes vêm sempre de `getComputedStyle` sobre os tokens
(`--google-*`, `--bg`, `--accent`, `--font-display`, `--font-body`) —
nunca hex/fonte fixa, herda qualquer troca de paleta ou logo sozinho.
`components/share-card.js` (`shareCardModalMarkup`) é só o HTML do
modal (nome + preview + botões); `features/share-card.js`
(`initShareCard`) abre via `createModal` (mesmo componente de
`install-guide.js`), redesenha a cada tecla no nome, baixa o PNG
(`canvas.toDataURL`) ou usa a Web Share API com arquivo quando o
navegador suporta (`navigator.canShare`/`navigator.share`, feature-detect,
sem fallback quebrado). Ponto de entrada hoje: botão "Já vou! Gerar meu
cartão" em `ingressos.html` (`data-share-card-open`); a feature é
genérica (recebe `event`/`schedule`/`createModal` por parâmetro), então
o mesmo botão funciona em qualquer outra página só chamando
`initShareCard()` de novo.

## Inscritos do Sympla: sync, gate do cartão e contador

**Inscrição acontece só no Sympla** (evento `s36cd5d`, `reference_id` 3591517).
A API do Sympla não tem webhook e, pra inscrição/venda, é só de leitura (existem endpoints de escrita só pro check-in de porta, não usados: ver `IDEAS_BACKLOG.md`); o site é estático e o token é
segredo, então a ponte é um job agendado, sem servidor nosso e sem custo:

- **Cadência real (medida em 2026-10-03):** configurado a cada 10 min, mas o GitHub o executa em média a cada **4,4 h** (máx. 8,3 h; 53 execuções
  em 10 dias, todas com sucesso, ~10 s, sem lógica de nova tentativa): agendamento do GitHub é "melhor esforço" e pula/atrasa execuções. Última
  rodada: 0 inscritos, 0 check-in, 0 não aprovados. Quem depende de dado fresco (cadastro do sorteio por ingresso, contador) deve rodar o job na
  mão antes: `gh workflow run sync-sympla.yml -R gdgcampinas/DevFest-Campinas-2026 --ref main`. A API v1.6.0 do Sympla também tem endpoints de
  escrita de check-in de porta (não usados; ver `IDEAS_BACKLOG.md`).
- **Job** (`.github/workflows/sync-sympla.yml`, a cada 10 min, só no `main`):
  `DevFestIA/tools/sympla-sync/sync.js` lê participantes (API v1.5.1, paginação por
  página, com e-mail, tipo de ingresso, `order_status`, check-in) e pedidos
  (v1.6.0, cursor, com `buyer_email`). A v1.6.0 devolveu participantes vazios em
  evento passado (medido no 2025), por isso as duas versões, ambas parâmetros do
  `createSymplaRepository`. Conta como inscrito só `order_status = APPROVED`.
- **Reconciliação idempotente** (`reconcile.js`, puro): cada participante entra pelo
  e-mail dele e pelo do comprador do pedido (participante tem prioridade). Estado
  anterior = 1 documento (`sync-state/<edição>`, um JSON), então cada rodada custa
  1 leitura e só as escritas do que mudou (cabe no plano grátis Spark).
  Cancelamento/reembolso remove sozinho. Se cair no meio, a próxima rodada refaz.
- **Dados no Firestore** (regras em `DevFestIA/firebase/firestore.rules`, colar à mão):
  `registrations/<edição>_<sha256(e-mail em minúsculas)>` = `{ edition, ticketName }`
  (nunca e-mail nem nome), `event-stats/<edição>` = `{ total }` (público),
  `sync-state/<edição>` (interno). Leitura só por `get` (sem `list`); escrita só
  pelo job (conta de serviço ignora as regras).
- **Chave única** (`docs/js/data/email-hash.js`, dual): o site e o job usam o MESMO
  arquivo pra derivar a chave, então escrita e leitura nunca divergem. Mesma ideia
  em `firebase-config.js` (dual): o job lê projeto e edição de lá.
- **Gate do cartão** (`features/registration-gate.js`, ligado por `EVENT.tickets.registrationGate`, hoje `false`: só virar `true` depois que o sync estiver rodando, senão o cartão trava pra todos): a pessoa digita o e-mail do
  Sympla, o navegador calcula a chave e faz `get`. Achou = libera o cartão e guarda
  a chave em `verified-registrations` (localStorage). E-mail sem inscrição mostra o
  botão de compra. `initShareCard({ gate })` é opcional (sem gate o cartão é livre);
  `?cartao=1` abre o modal sozinho (link pro e-mail de confirmação do Sympla).
  Limite conhecido: qualquer um pode testar se um e-mail conhecido está inscrito
  (só revela "tem cartão", sem nome nem dado). A avaliação de palestra NÃO ganhou
  gate de inscrição de propósito: sem servidor ele seria só de interface (burlável
  no DevTools); a defesa real continua sendo o check-in por palestra.
- **Contador** (`features/registration-counter.js`, chamado uma vez em `initShell()`):
  lê `event-stats/<edição>` e mostra "N pessoas já garantiram a vaga" em qualquer
  página que tenha `#registrationCounter` (Home e Ingressos). Só com
  `EVENT.tickets.salesOpen` e a partir de `EVENT.tickets.counterMin` (30). Qualquer
  falha deixa escondido. `runAfterModules()` (app.js) é o jeito único de esperar os
  módulos do Firebase; `talk-feedback.js` usa o mesmo.
- **Painel** (resumo de cada execução do job no Actions; o repositório é público, então só totais): inscritos,
  check-ins no Sympla, por tipo de ingresso e respostas do formulário (camiseta),
  sem ir pro Firestore. Formato do `custom_form` ainda não observado (2026 sem vendas
  no dia da implementação): confirmar na primeira execução real.
- **Relatório pós-evento** (`event-report.yml`, sob demanda): só totais (inscritos,
  presença na porta, check-ins e notas do evento), pro media kit e patrocinadores; o
  relatório completo roda no computador (`REPORT_PRIVATE_FILE`, `deliver-report.js`).
- **Configuração única** (secrets do repositório): `SYMPLA_TOKEN` e
  `FIREBASE_SERVICE_ACCOUNT` (conta de serviço com a função "Cloud Datastore User").
  O hash do evento (`SYMPLA_EVENT_ID_HASH`) não é segredo e fica nos workflows.
  Sem os secrets o job só avisa e termina com sucesso.
- Testes: `node --test DevFestIA/tools/sympla-sync/sync.test.js DevFestIA/tools/event-report/build-report.test.js DevFestIA/tools/event-report/deliver-report.test.js` (rodam no CI).

## Firebase (Firestore) — check-in e feedback

Único pedaço do site com escrita compartilhada entre visitantes; todo o
resto continua estático/sem backend (decisão mantida). Um projeto
Firebase só (`DevFest-Campinas`, console.firebase.google.com), nunca um
por edição — o ano é dado (`CURRENT_EDITION`/`KNOWN_EDITIONS` em
`data/firebase-config.js`), não projeto nem coleção separada, pra
permitir comparar edições depois sem UNION manual entre bancos.

- **SDK via CDN, `type="module"`** (o Firebase 9+ só existe como ES
  module; o resto do site é script clássico, então só os arquivos que
  tocam o SDK viram módulo — `firebase-client.js`, `firestore-repository.js`
  e os 3 repositories finos). Um módulo não expõe nada por `export` pro
  resto do site: cada um termina com `window.algumaCoisa = algumaCoisa`,
  então quem consome (`checkinRepository`, `feedbackRepository`) usa como
  qualquer outro repository do repo, sem saber que por baixo é módulo.
- **Ordem de execução importa:** scripts clássicos rodam sincronamente,
  na ordem do HTML, sempre antes de qualquer `type="module"` (que é
  sempre adiado pro fim do parsing, como `defer`). Então nada no
  bootstrap síncrono de uma página (`initShell()`, `initXxx()` chamado
  direto no `<script>` da página) pode depender de `window.checkinRepository`
  existir ainda — só dentro de um handler de clique, depois que a página
  carregou de verdade, é seguro.
- **1 documento por pessoa por chave:** id do documento é
  `"<uid>_<entryKey>"` (uid anônimo do Firebase Authentication, sem
  senha/e-mail). `createFirestoreRepository().add()` sempre faz
  `setDoc` "criar"; a regra de segurança recusa a segunda tentativa como
  "update", travando "1 registro por pessoa" sem checagem no cliente
  (que dá pra burlar).
- **Regra de segurança é a única defesa de verdade** — o site é estático
  e público (GitHub Pages), a `apiKey` do Firebase não é segredo. Texto
  da regra vive em `DevFestIA/firebase/firestore.rules` (sem deploy
  automático: colar manualmente em Firebase Console → Firestore →
  Regras a cada mudança). Valida `edition` contra `KNOWN_EDITIONS`, só
  permite `create` (nunca `update`/`delete` do client), tipo/tamanho de
  campo, e que o prefixo do id do documento bata com o uid de quem
  escreve.
- Coleções do visitante hoje: `checkins`, `talk-feedback`, `event-feedback` (e, do concurso da sessão, `contest-projects` e `contest-votes`; ver "Destaque de sessão"). Nenhuma
  tem leitura pública pelo client (`allow read: if false`); `registrations`/`event-stats` são
  do job do Sympla (ver seção própria). Nota média/agregado de avaliação
  NUNCA é exibido publicamente (decisão definitiva), então não há leitura pública dessas coleções.

## Repository pattern for static data

`docs/js/data/repository.js` exports `createRepository(data, extraMethods)`,
a thin factory (`{ getAll: () => data, ...extraMethods }`) that every
`data/*.js` collection file wraps its export in (`statsRepository`,
`sponsorsRepository`, `teamRepository`, `testimonialsRepository`, ...);
page bootstraps read through `getAll()`. **Not wrapped yet:** `EVENT`,
`TRACKS`, `SCHEDULE` (read directly in dozens of places; needs its own pass). It exists purely to
standardize *access* (`repository.getAll()` instead of referencing the
global `const` directly) — this site has no backend or API, so there is
no real fetch to hide. Must load before any `data/*.js` that calls
`createRepository()` (see script order in every page's `<head>`).

## Schedule: day plan and builder

`schedule.js` only *declares* the day (`DAY_PLAN`); the time math and mock
talks live once in `data/schedule-builder.js`:

- `talkWindows("09:00", 4)` → 4 consecutive windows, each `talkMin` (40,
  Q&A included) + `gapMin` (5 changeover) = 45 min pitch.
- `buildSchedule(plan, { eventTime, tracks, speakerPool })` turns the plan
  into `SCHEDULE`. Plan items: `{ banner, room?, start, end }` (combined
  session) or `{ talks: [{start,end},...] }` (one slot per window, one
  mock talk per track, rotating `MOCK_SPEAKERS`).
- Current plan (2026-10-16, decisão do Renato; sem Standup): 08:00 to 08:20 Credenciamento, 08:20 to 08:50 Abertura, 4 slots from 09:00 (09:00, 09:45, 10:30, 11:15),
  12:00 to 13:20 Almoço, 13:20 to 13:30 Retorno, 5 slots from 13:30 (13:30, 14:15, 15:00, 15:45, 16:30),
  17:15 to 18:00 Encerramento (9 slots × 4 tracks). Pessoas e palestras seguem MOCK (só os horários são os reais).
- Changing hours or slot count = editing `DAY_PLAN`. `schedule.dev.js`
  must mirror it (edit both).
- Load order in every page: `repository.js`, `mock-links.js`, `mock-photo.js`,
  `mock-logo.js`, `mock-speakers.js`, `mock-talks.js`, `schedule-builder.js`, then `schedule.dev.js`/`schedule.js`.

## Design tokens (colors and fonts)

All in `docs/css/tokens.css`, in three layers (only the first holds literals):
1. Brand palette `--google-blue/red/yellow/green` (same 4 colors as the new GDG Campinas logo; hex fallback then oklch).
2. Semantic: track colors `--ia`, `--webdata`, `--mobile`, `--mentoring` point at palette items; `--accent` (green, was `--neon`), `--live`, `--amber`.
3. Typography: `--font-display` and `--font-body`, both Google Sans (variable, weight 400-700, latin subset, self-hosted). Google Sans Text is NOT bundled: it is not in the open-source `google/fonts` repo, so its license for self-hosting is unconfirmed. `styles.css` never names a font.
Changing a color = edit `tokens.css`; changing the font = `fonts.css` + `tokens.css` + the `<link rel=preload>` in the 7 pages. Google Sans tops out at weight 700 on Google Fonts, so `800` declarations render as 700.

## Key design decision: zero per-track CSS

Every track-colored element (talk card, tab, legend item, modal detail,
"before you come" card) reads its color from `track.color` in
`schedule.js` and sets `--track-color` inline via JS. **No CSS rule
targets a track id** (no `.talk[data-track="ia"]{...}` style blocks).
Adding, renaming, or recoloring a track is a one-line change in
`TRACKS`; the only CSS involved is the color token itself
(`--ia`, `--webdata`, `--mobile`, `--mentoring` in `tokens.css`), never a per-track rule. 4 tracks today: IA,
Front-end/Back-end/Data, Mobile/Agile, Carreiras & Mentorias.

Same principle applies to track count: the agenda grid and legend use
`repeat(var(--track-count), 1fr)`, set once from `TRACKS.length` in
`initShell()` (`app.js`). Generic card grids (`.faq-grid`, used by
"Antes de vir", "Trilhas", Patrocínio benefits) use
`repeat(auto-fit, minmax(240px, 1fr))` instead, so column count follows
the number of cards, not the number of tracks.

## Dev/prod pattern for sensitive data (line-up)

`docs/js/data/schedule.dev.js` holds real speaker data and is
gitignored — never committed before the public reveal. Every page's
`<script>` block tries to load it first (`onerror` fallback, no async);
if it 404s (always the case in production), it falls back to
`schedule.js` (mock/"coming soon"). `mock-speakers.js` must load before
either, since the mock schedule references `MOCK_SPEAKERS` directly.

To reveal the real line-up: copy `schedule.dev.js` content into
`schedule.js`, commit, push. From reveal onward, keep both files
identical — always edit both together.

## Marca e logo (sessão 6)

- **Fonte única:** `docs/assets/brand/gdg-icon.svg` (espiral em 4 cores) e as duas versões
  horizontais `gdg-logo-dark.svg` (texto claro, pra fundo escuro, a usada no site) e
  `gdg-logo-light.svg` (texto escuro, pra fundo claro, ex.: certificado). Foram extraídos do vetor
  do PDF oficial (`gdg-campinas-logo.pdf`, Illustrator): as formas vêm do PDF, as CORES são as do
  PNG oficial (`#3186FF` azul, `#FC413D` vermelho, `#FFEC00` amarelo, `#00AF57` verde), porque o
  PDF traz uma conversão de cor mais apagada. Mono (1 cor) existe só como PNG do Renato, não usado.
- **Paleta do site = cores do logo:** `css/tokens.css` (`--google-blue/red/yellow/green`, hex +
  oklch) foi alinhada a essas 4 cores; as cores das trilhas seguem a paleta.
- **Onde aparece:** header (`EVENT.hosts[].logo`, logo horizontal; sem `logo` cai em ícone + nome),
  favicon SVG + PNG 32, `apple-touch-icon` 180, ícones do app 192/512 (zona segura de 60%),
  `og-image.png` 1200x630, cartão "Eu vou!" (desenha `event.hosts[0].logo` no canvas; sem logo,
  cai pro texto) e a galáxia do hero.
- **Regerar tudo:** `DevFestIA/design/build-brand-assets.sh` (rsvg-convert + Chrome + sips) lê o
  SVG e os designs em `DevFestIA/design/`. Trocar o logo = trocar o SVG e rodar o script.
  O service worker cacheia `/assets/` por caminho: ao trocar ícones, subir `SW_VERSION` em `sw.js`.
- **Galáxia do hero** (`features/hero-galaxy.js`, dados em `data/hero-galaxy.js`): o próprio ícone
  girando muito devagar atrás do hero da home (tema "Do Local ao Infinito"), dentro do palco
  `#heroStage`, PRESA no retângulo do card (mesmas laterais e cantos arredondados, `clip-path` além de
  `overflow` por causa do Safari do iPhone); nada dela aparece fora do card. O card do hero fica 72% opaco
  pra ela aparecer.
  Ela gira em volta de UM centro (`pivotX`/`pivotY` em `data/hero-galaxy.js`, o "olho" azul+vermelho do logo,
  que tem dois olhos), colocado no meio do card: girar pelo meio do desenho fazia os olhos orbitarem e o
  quadro parecer descentralizado. Tudo é dado (imagem, volta em
  segundos, opacidade, tamanho relativo à ALTURA do hero com teto `maxWidth` em `vw` (no celular a
  espiral não passa da tela), posição; centralizada, igual em qualquer aparelho). Com "Reduzir
  movimento" ligado no aparelho (macOS/iOS: Acessibilidade > Movimento) ela gira MAIS DEVAGAR
  (`reducedMotionSeconds`, 240 s por volta contra 80 s), sem parar; `null` = parada nesse caso.
  Decisão do Renato: o logo precisa girar, então não fica parada por padrão. `?movimento=1`
  força a velocidade normal mesmo com "Reduzir movimento" (telão do evento).

## Mascote Gumble (2026-09-30)

- **Identidade:** Gumble, chamado de Gumble, é a fênix do GDG Campinas. A narrativa é a reconstrução de Campinas, conhecida na campanha como Cidade Fênix, e o renascimento da própria comunidade.
- **Referência visual aprovada:** o mascote é vermelho, laranja e amarelo, com expressão determinada e proporções atléticas; não pode se tornar chibi nem receber logo/símbolo no peito.
- **Arquivo de materiais:** `../../../Design/mascote-gumbleton-2026/` no guarda-chuva GDGCampinas. O inventário e as restrições ficam em `../../../docs/Marca_e_Mascote_2026.md`.
- **Estado no site:** o mascote ainda não foi aplicado automaticamente no site. Antes de alterar favicon, OG image, galáxia, HTML ou outros recursos públicos, perguntar ao Renato e seguir o fluxo normal de Git, testes, documentação e deploy.

## Fundo estrelado

`initStarfield()` (features/starfield.js) injeta, uma vez por página via
`initShell()`, uma camada fixa atrás de todo o conteúdo (`.site-bg`,
`z-index:-1`, `pointer-events:none`): o acento de circuito colorido
(`assets/img/bg-circuit.webp`, `object-fit:contain`, sem esticar/cortar) e
duas camadas de estrelas geradas por CSS puro (`box-shadow` por ponto,
coordenadas fixas em `data/starfield.js`, não geradas em runtime). O circuito
entra em duas janelas (`.bg-circuit--top`/`--bottom`, `background-position`
topo/rodapé, `background-size:100% auto`): a mesma imagem ancorada nas duas
bordas da tela sem esticar e sem cortar os cantos — uma imagem centralizada
só deixaria o desenho flutuando no meio. Tremeluzir
via `@keyframes`; a regra global de `prefers-reduced-motion` (topo do
styles.css) já zera a duração da animação para quem pede menos movimento,
sem código extra aqui. Nenhuma página tem esse HTML no próprio arquivo —
mesmo padrão do rodapé e do nav, uma função, sete páginas.

## Header hosts (co-hosts/sponsors)

`EVENT.hosts` in `schedule.js` is an array, not a fixed pair — the
header renders 1..N logos with an auto-generated "+" separator
(`renderBrand()` in `app.js`). Add entries there when partners are
confirmed; no HTML/CSS change needed.

## Talk card and "Minha agenda" (favorites)

- Card (`trackCardMarkup`): track label + time chip (turns into "Em N min" for the next slot, "AGORA" + progress bar when live), title, optional format chip + up to 2 `#tags`, ringed avatar(s) with name, "cargo · empresa" and LinkedIn, footer with duration, star and room. Everything optional appears only if the talk data has it: `format` (id of `TALK_FORMATS`), `tags: []`, `speakers[].photo/title/company/linkedin`. The old `level` field is gone. Card options for agenda and "ao vivo agora" come from one place: `talkCardOptions()` in `agenda.js`.
- Favorites: `favoritesRepository` (localStorage key `devfest-campinas-2026:favorites`, no backend, per browser). Key = `talkKey(slot, trackId)` = slot start ISO + track id. `initFavorites(rootEl, repo)` is one delegated listener that syncs every star sharing a key (grade card, home hero, modal). Grade also has the "Minha agenda" toggle (`favorites-filter.js`), which respects the active track tab. Home hero shows the star too.
- Swap storage (or the whole repository for an API) by changing only the `createPersistedSetRepository` call in `data/favorites.js`.
- Formats and icons are data (`talk-formats.js`, `icons.js`): a new format is one line, no CSS.

## Track rooms (historic places)

`TRACKS[].room` and the room of the Abertura/Encerramento banners in `DAY_PLAN` are built with `roomFor(place)` in schedule.js/.dev.js ("Sala <lugar>"): IA `Observatório`, Front/Back/Data `Estação`, Mobile/Agile `Lagoa do Taquaral`, Carreiras `Mercadão Central`, opening and closing `Calçadão Central`. The name pattern lives only in `roomFor`; changing a place is one argument. It shows in the Grade legend, talk cards, modal and the home "ao vivo agora" with no other code. Names are decorative and may not match the real venue rooms (venue still TBD).

## Track icons

Each entry in `TRACKS` (schedule.js/.dev.js) has `icon`, a name from `data/icons.js` (IA `sparkles`, Front/Back/Data `code`, Mobile/Agile `phone`, Carreiras `rocket`). Only the home "Trilhas" section shows it (`tracks-overview.js` via `iconMarkup`, default `grid` when a track has none). New track icon = one entry in `icons.js` + the `icon` field.

## Line-up model: talk <-> speaker <-> schedule (all interlinked)

- One source of people (`mock-speakers.js`, later the real line-up) and one catalog of talks (`mock-talks.js`). A talk references people only by `speakerIds`; `buildSchedule(plan, { speakerPool, talkCatalog })` resolves them into the same speaker objects (no copies) and warns in the console on an unknown id.
- Everything else derives from `SCHEDULE`: `extractSpeakers()` (features/speakers.js) builds the Palestrantes gallery AND the home "Destaques" pool, dedup by `id`, listing every talk of each person.
- Navigation both ways: speaker card -> talk (same modal as Grade, via `[data-slot-index][data-track]`), talk modal -> speaker profile (`palestrantes.html#speaker-<id>`, highlighted and scrolled on arrival), Destaques -> profile. LinkedIn appears on the talk card, the modal, the gallery card (mock URL: `MOCK_LINKEDIN_URL` in `mock-links.js`, one place).
- Favorites (`Minha agenda`) work in Grade, home hero, modal, and Palestrantes.
- Track filter (`features/track-filter.js`): one module for the tabs (`renderTabs`, optional per-track counts, `initTabSelection`) reused by Grade (`initTrackFilter`, cards) and Palestrantes (`initSpeakerTrackFilter`, people with a talk in that track, showing only that track's talks). A link to a speaker hidden by the filter (`#speaker-<id>`) resets the filter to "Todas as trilhas" via the injected `showAll`. The selected tab is centered on narrow screens.
- The line-up is public (`EVENT.lineupRevealed = true`) with mock data, by decision of the organizers. Real line-up = replace the catalog/speakers with same-shape data (photo, real LinkedIn).

## Site nav

`docs/js/components/site-nav.js` is the single source of the page list
(`SITE_PAGES`). Every page calls `renderSiteNav(activePageId, mountEl)`
once from `initShell()`. Adding, renaming, or reordering a page is a
one-line change there — never edit nav HTML per page. `nav: false` keeps a page
out of the menu but in the offline pre-cache (the quiz, linked from a home CTA).
`devOnly: true` (Sorteio, 2026-09-30) keeps a page out of the menu unless
`reveal` is true (`?lineup=1`/DEV mode) — `renderSiteNav` now takes
`{ reveal }`, passed by `initShell()`; the page itself is a second layer of
the same gate (`renderOrConstruction`, see "Sorteio" below), so a direct hit
on the URL in PROD also sees "em breve", not the real page.

## Mock content (until real data arrives)

All mock people, companies and links are fictional and live in `data/`: speakers and talks (see "Line-up model"), team (`team.js`, ALL REAL now, no mock people left — 4 organizers (Renato Ramos, Bianca Issa, Michel Salomé, Carlos Santos, none with `cargo` confirmed yet) and 21 volunteers (25 people), ordered alternating woman/man with the extra men trailing (Renato's call, 2026-09-30); `person()`'s `linkedin` and `photo` are both optional (missing linkedin = no social icon, missing photo = initials via `avatarMarkup()`) — Bianca has LinkedIn, photo and bio (all 4 organizers are complete except `role`); Carlos Santos (formerly listed as "Carlos H") and Michel have LinkedIn and photo (full-body original, cropped to the bust via the optional crop field of `build-team-photos.sh`); 23 of 23 real people have a real photo in `assets/img/team/` (`DevFestIA/design/build-team-photos.sh` regenerates the `.webp`s from local originals, never committed), `teamPhoto(slug)` in `team.js`; optional `bio` (1-3 sentences, `\n\n` splits paragraphs; so far 17 people have one (Michel Salomé, Matheus Naitzki Angeloni, Vânia Gomes Marinelli, Henrique Ribeiro Medeiros da Silva, Leonardo Araújo, Bianca Issa, Renato Ramos, Ricardo Koiti Matsushita, Davi Andrade, Letícia Fernandes Camargo de Campos, Pedro Escobar Missola, João Estevão Camilo, Paula Santos, Camila Fernanda Ignacio, Mayne Gabriele da Silva, Gustavo Costa, Henrique Ferreira Rodrigues da Silva)): only people with `bio` get a clickable card (`role=button`, Enter/Space, a "Conheça mais →" hint under the role in the card's `--track-color`) that opens a person-detail modal (`components/person-detail.js` markup on the generic `components/modal.js`, wired by `createPersonModal()` in `features/team.js`; `renderPersonGrid` takes `onSelect`) — no heading, the photo bleeds edge-to-edge to the modal border with the person's `--track-color` bar on top (`--modal-pad-x/-y` vars on `.modal-card` let content bleed consistently across breakpoints; `.modal-close` got `z-index:2` to stay above it), same idiom as the card itself; `TEAM_TYPE_COLOR` gives each card a top bar by `type` (blue for organizador, green for voluntario, `person-card.js`'s `--track-color`, same idiom as info-card.js); volunteer `role` is gendered ("Voluntária"/"Voluntário") per person, no generic "(a)"), sponsors (`sponsors.js`, 5 tiers, 12 fictional companies with generated logos), partner communities (4), testimonials (3, with optional `role`). Person photos come from `mockPhoto()` (external stock service, hand-picked numbers; do not add numbers without looking at the image), logos from `mockLogo()`. Replacing mock with real = same shapes, real `photo`/`imageUrl`/`link`.

## Usage analytics

- Screens never call analytics. They tag elements with `data-track-event` (plus optional `data-track-place`, `data-track-target`, `data-track-kind`) and one delegated click listener in `features/analytics.js` turns each click into an event. Current events: `cta_click`, `talk_open`, `favorite_toggle`, `track_filter`, `my_agenda_view`, `calendar_add`, `agenda_export`, `agenda_share`, `shared_agenda_save`, `speaker_profile`, `sponsor_click`, `footer_link`, `pwa_install`. New event = add the attribute in the markup.
- The provider is an injected adapter (`ANALYTICS_ADAPTERS`, today only GoatCounter: cookieless, free, no personal data). `data/analytics.js` has `endpoint: ""`, so nothing loads until it is filled with `https://<code>.goatcounter.com/count` (account creation is up to the organizers). Moving to Google Analytics later = one new adapter + `provider`.
- Debug: open any page with `?analytics=debug` to log every event in the console.

## Offline (PWA)

- `docs/manifest.webmanifest` (installable, standalone), icons `assets/icons/icon-192.png` and `icon-512.png` (source `DevFestIA/design/app-icon.html`, regenerate when the new logo arrives), `docs/sw.js` (service worker) and `features/pwa.js` (registration, "Instalar app" button, "sem internet" bar).
- `sw.js` has no hand-written file list: on install it reads `SITE_PAGES` (importScripts of `site-nav.js`), fetches every page, everything they reference (src/href, including the schedule loaded through `onerror`), CSS `url()`s and the manifest icons. Pages are network-first (cache when offline, keyed by path so `?demo=`/`?agenda=` reuse it), files with `?v=N` or under `/assets/` are cache-first (the URL changes when the file does), everything else network-first. Same origin only (mock avatars from pravatar are not cached).
- Bump `SW_VERSION` in `sw.js` only when the worker logic changes (it drops old caches). Emergency: open any page with `?nosw=1` to remove the worker and its caches.
- "Instalar app" (`initInstallPrompt` in `pwa.js`): the button is always shown until the app is installed (`isRunningAsInstalledApp()`). With the native `beforeinstallprompt` (Chrome, Edge, Android) it opens the browser dialog; without it (iPhone/Safari, Firefox, in-app browsers) it opens a modal with the steps of the platform. `features/install-platform.js` picks the platform id from ordered rules (`INSTALL_PLATFORM_RULES`, pure, takes `{ ua, maxTouchPoints }`), `data/install-guides.js` holds the steps, `components/install-guide.js` the markup, `components/modal.js` the modal. New platform = one guide + one rule. The click carries `data-track-kind` `native` or `guide`. Every page that loads `pwa.js` must also load the six scripts above; `tools/check-install.js` (CI) fails if one is missing (Patrocínio was missing two, so the button would have thrown there).
- The manifest lists `any` and `maskable` icons separately (same files: the artwork already sits in the 60% safe zone) and has an `id`.
- The Browser pane in the desktop app does NOT support service workers; test with real Chrome (a CDP script drove it: install, offline reload of home/grade/speakers, kill switch).

## Share metadata and SEO

- Every page has static `og:*`, `twitter:*`, `canonical` and a per-page `description` in its `<head>` (social crawlers do not run JavaScript, so this repetition across the 7 pages is unavoidable in a zero-build site). `DevFestIA/tools/check-meta.js` (also a CI step) fails if any page is missing tags or has a wrong `og:url`, `og:image`, sitemap entry or robots line.
- `EVENT.url`, `EVENT.description`, `EVENT.image` in schedule.js/.dev.js are the source; `docs/assets/img/og-image.png` (1200x630) is rendered from `DevFestIA/design/og-image.html` (headless Chrome command in the file). Re-render it when the new logo arrives.
- `features/seo.js` builds the schema.org `Event` JSON-LD from EVENT, SCHEDULE and the ticket types (one `Offer` per type, `PreOrder` until `EVENT.tickets.salesOpen` is true; the venue name only when `EVENT.venueConfirmed`).
- `docs/sitemap.xml` and `docs/robots.txt` are static; add a page there and in `SITE_PAGES`.

## Calendar and sharing

- `features/calendar.js` is pure: one entry shape `{ uid, title, start, end, location, details, url }` feeds the Google Agenda link and the `.ics` (RFC 5545: CRLF, escapes, 75-octet folding, UTC times, 10 min alarm). `eventLocationLabel()` only includes the venue when `EVENT.venueConfirmed` is true.
- `features/talk-index.js` maps talkKey and a short share code (`0945.ia` = start time + track id) to schedule entries, and turns a talk into a calendar entry.
- `features/calendar-actions.js` (delegated click): per-talk `.ics` from the modal, and "Exportar (.ics)" for the whole Minha agenda. It returns the `{ index, event, siteUrl }` context that `initTalkDetails` and the share feature reuse.
- Sharing has no backend: `?agenda=0900.ia,1030.webdata` on the Grade. The owner gets a bar (export, WhatsApp, copy link); whoever opens the link sees a banner and can save all of it to their own agenda (`favoritesRepository.addAll`). Unknown codes are ignored.

## Accessibility rules (keep them)

- `--muted-dim` (tokens.css) is text-safe: at least 4.5:1 (WCAG AA) over cards and background. Do not go darker.
- No visible text below 12px. Keyboard focus is one global `:focus-visible` rule in styles.css; only add a specific one if the offset or radius must differ.
- `features/a11y.js`: skip link ("Pular para o conteúdo", target = first block after `<header>`, no markup per page), `prefersReducedMotion()` and `motionSafeBehavior()` for programmatic scrolling; CSS also shortens animations and transitions under `prefers-reduced-motion`.

## Tickets and the registration CTA

`features/tickets.js` has one source of CTA state, `ticketCtaState(EVENT.tickets)`: `url` set = buy button (Sympla), no url but `waitlistUrl` = "Avise-me quando abrir", neither = status pill ("Em breve"). It feeds every place the button shows: header (all pages, via `initShell`), fixed bottom bar on mobile (hides while the tickets section is on screen), hero countdown card, and the ticket cards on the home. Ticket types are data (`data/tickets.js`): name, price, benefits, color, `featured`/`badge`, optional per-type `url`. A type without `price` shows `TICKET_PRICE_TBD` ("Valor a definir") and no schema.org Offer; today only Grátis has a price (0). `EVENT.tickets.url` now points to the published Sympla event (`https://www.sympla.com.br/evento/devfest-campinas-2026/3591517`, no tracking params) and `salesOpen` is `true`, so every CTA (header, bar, hero, cards) is a buy button. Empty `url` again brings back the "Em breve" pill.

## Sponsors section

`docs/js/data/sponsors.js` exports `SPONSORS`, a list of
`{ tier, elements: [{name, link, imageUrl, description?}] }`. The
section (`js/features/sponsors.js`) hides itself entirely while empty.
`description` is optional; `sponsor-card.js` renders logo (white box) +
name + description when present. Partner communities reuse the same
function without a description. Currently mock data (1 placeholder item
per tier). Fill in tiers when sponsors are confirmed.

## Ticker

`features/ticker.js` builds the scrolling banner from `EVENT`/`SCHEDULE`
(no separate copy of name/date). `initShell()` calls it on every page
that has a `#ticker` element (all seven do, right after `<body>`).

## PROD x DEV (mesmo site, um parâmetro, salvo no navegador)

**Exceção (2026-10-01): a página Time é 100% real e aparece igual em PROD e DEV** (`pages/time.js` não usa mais `renderOrConstruction`; as chaves `time.organizersSoon`/`time.volunteersSoon` saíram do EN). Continuam atrás do gate: Grade/line-up, patrocinadores, comunidades, ingressos (mock) e o Sorteio (`devOnly`).

Não existe deploy/config separado pra PROD e DEV — os dois são a mesma
URL publicada, só muda o estado de `reveal`. `EVENT.lineupRevealed = false`
(PROD, padrão). `?lineup=1` entra no modo DEV **e grava em
`sessionStorage`** (`devfest-campinas-2026:dev-mode`, `resolveReveal()` em
app.js): assim, clicar no menu pra outra página continua em DEV mesmo
sem o link carregar o parâmetro de novo — antes disso, `?lineup=1` se
perdia a cada navegação, o que o Renato relatou como "horrível". Um selo
fixo "DEV — sair" (`warnIfDevMode()`, canto inferior direito, só aparece
quando o modo veio do sessionStorage) linka pra `?lineup=0`, que limpa o
armazenamento e volta pro PROD de vez. **`sessionStorage`, não
`localStorage`, de propósito:** reseta sozinho quando a aba/navegador
fecha — depois de o Renato ficar preso em modo DEV por dias num
navegador de teste (achando que era bug do site), trocamos pra isso:
persiste enquanto navega dentro da mesma sessão, mas nunca fica "grudado"
pra sempre. Sem `sessionStorage` (modo privado bloqueado): `?lineup=1`
ainda funciona nessa página, só não sobrevive à navegação — nunca quebra
a página.

`resolveReveal()` controla, em cada página, TUDO que ainda é mock:
- **Grade:** `reveal` falso troca a página inteira (`<main>`) por um
  aviso único — não faz sentido mostrar 36 cards "Título a confirmar"
  quando dá pra dizer isso uma vez só.
- **Patrocinadores, comunidades parceiras, time (organizadores e
  voluntários), ingressos:** cada seção usa `renderOrConstruction()`
  (`features/reveal-gate.js`) — chama a função de render de verdade só
  se `reveal`; senão troca o conteúdo por `constructionNoticeMarkup()`
  (`components/construction-notice.js`), com uma mensagem própria por
  seção. Generic o suficiente pra qualquer seção nova entrar no mesmo
  gate sem duplicar lógica.
- **Título/palestrante do line-up** (Home/Grade/Palestrantes/modal):
  infra mais antiga (sessão 2) que já existia — "Título a confirmar",
  "Em breve" em `track-card.js`, não mexida por essa mudança.

A antiga faixa amarela fixa no topo (`warnIfMockContent`) foi removida —
virou redundante depois que cada seção já mostra o próprio aviso.

`docs/DEV/` e `docs/PROD/` são páginas de atalho pra ativar/desativar o
modo DEV sem repetir `?lineup=1`/`?lineup=0` — pedido do Renato depois
de reclamar que o parâmetro se perdia a cada clique no menu.
`DEV/dev-loader.js` é o único arquivo com lógica (grava a chave,
busca a página real via `fetch()`, reescreve o documento com
`<base href="../">` pra resolver os caminhos relativos); cada
`DEV/<página>.html` (index, grade, palestrantes, time, patrocinio,
ingressos, codigo-de-conduta) é só um wrapper de uma linha com
`data-target="<página>.html"` — zero lógica duplicada entre eles. A URL
fica em `/DEV/<página>` (nunca pula pra fora, era o que o Renato queria);
sem `fetch` (offline/CORS) cai pro redirect simples. `PROD/index.html`
só limpa a chave e redireciona pra `index.html` (sair do DEV não precisa
manter URL própria). Ambos ficam fora do sitemap/OG (`check-meta.js` só
varre `docs/*.html` no nível raiz, não entra em subpasta) e com
`noindex`.

`/DEV/*` e `/PROD/*` também pulam o service worker inteiro
(`isUtilityRoute()` em `sw.js`) — nunca respondem do cache, sempre rede
direto; sem isso, uma rede instável podia cair pro fallback offline e
servir uma página velha ali (aconteceu: o Renato viu mock numa `/PROD/`
que já devia estar limpa). `dev-loader.js` também busca a página real com
`{cache: "reload"}`, ignorando o cache HTTP normal do navegador.


## URL overrides (testing)

- `?demo=2026-11-28T09:15` (seconds optional) — simulates event time,
  advances in real time from that offset (never freezes).
- `?lineup=1` — forces the line-up to show even before
  `EVENT.lineupRevealed` is true.
- `?lang=en` / `?lang=pt` — idioma da página (fica gravado no navegador).

## Deploy checklist

1. Edit files.
2. `node --check` every changed `.js` file.
3. Bump `?v=N` on every `<link>`/`<script>` in every `.html` whose
   referenced file content changed.
4. Test locally (`cd docs && python3 -m http.server 8080`), walk
   through `?demo=` transition points, check console for errors.
5. `git commit` (English, no AI co-author line, no AI mention, ever).
6. `git push origin development`.
7. CI runs `node --check`, then auto-promotes to `main`. Confirm live
   via `curl`/browser before considering it done.

## TBD (fill in before the event)

- Event venue and address (`EVENT.venue`, `venueConfirmed`; the date is set).
- Real room names and MCs (`TRACKS[].room/mc`; rooms are landmark mocks, MCs "MC a definir").
- Plenárias (full-width featured-speaker slot): mockup approved, variant A/B/C pending, see handoff.
- Real line-up (replace `mock-talks.js` and `mock-speakers.js` with same-shape data, real photos and LinkedIn), real sponsors and communities, testimonials, team, ticket values (the Sympla link is already set).
- The recap video of 2025 (`data/video.js` still has the 2017 one). (New logo: done, see "Marca e logo".)
- Parking/food images (`PARKING_IMAGES`/`FOOD_IMAGES` in `app.js`, still empty).
- Before the event: run "🧹 Limpar dados de teste" (dry run, then for real) and `reset-teste.html` on the test devices; switch `EVENT.tickets.registrationGate` on after a real registration test; see handoff "Pendências".
- Logística física do QR ao vivo (`checkin-display.html`): qual tela/tablet por sala, quem monta no dia.

## Fase 18 a 23 de outubro de 2026 (sessão 15B, resumo técnico)

- **Ingressos abertos em PROD** (Sympla): `data/schedule.js` com `waitlist.enabled:false`, `registrationGate:{enabled:true}`, `showCounter:false`; selo "Vagas limitadas" (sem número); hero da home (`hero-tickets`) e topo de `ingressos.html` (`tickets-hero`); camiseta como destaque (`showcase:"tshirt"`), galeria (`tshirt-gallery`) e guia de tamanhos (`tshirt-sizes`, atalho no cartão). Nada sobre o fornecedor das camisetas em lugar nenhum.
- **Cartão "Eu vou" e trava de inscrição:** `share-card.js` com arte única `assets/img/share-card/eu-vou.webp` e plaquinha do nome; só quem se inscreveu pelo Sympla gera o cartão (`registration-gate.js` + `registration-sync.js`). O Worker `devfest-album-proxy` ganhou `POST /sync` (cooldown 2 min) que dispara o workflow `sync-sympla.yml` (só `workflow_dispatch`) e cron horário `0 * * * *`; subir para `*/15` na semana do evento. Repositório público: logs do sync NUNCA com dado pessoal.
- **Fundos de tela:** `fundos.html` (+ `/DEV/`), 9 fundos (`data/wallpapers.js`), cena do telão `mural-wallpapers-scene` (`fundos-1`, `fundos-2`) com QR.
- **Telão 4:3 1080p:** `telao.html` sempre com dados de PRODUÇÃO (`setDevModeStorage(false)`), `alwaysReveal:false`, modo quiosque (`iniciar-telao.bat`, `TELAO_WINDOWS.md`), `telao-fullscreen.js`, margem segura 3%. Sem line-up/patrocinador de teste.
- **Fotos do campus (2026-10-30, liberadas em PROD):** `data/venue-photos.js` (`VENUE_PHOTOS_CONFIG.public`, lista `VENUE_PHOTOS`, textos) alimenta a galeria da página Como chegar (`components/` + `features/venue-photo-gallery.js`, `css/venue-photo-gallery.css`) e a cena `venue` "Onde estamos" do telão (`components/mural-scenes/mural-venue-scene.js`, local lido de `data/venue.js`). Uma chave (`public`) libera as duas; só a foto `featured` (H-02) cita o prédio do evento. Imagens em `assets/img/campus/`.
- **Local do evento:** `data/venue.js` com `public:false` (PUC Campinas - Campus I) até o Renato mandar "libera o local".
- **Patrocinadores reais apenas:** GDG (Master), FalaBoss (Especialista), FIAP (Pleno); demais cotas vazias.
- **Portão de moderador:** `moderator-access.js` (+ componente, textos, repositório) protege admin e telas de moderação.
- **Armadilha:** o GitHub pode não disparar Validar/Pages; conferir o site NO AR e, se preciso, `gh api -X POST repos/gdgcampinas/DevFest-Campinas-2026/pages/builds`.
- Pendências e ideias: bloco "Pendente com o Renato (2026-10-23)" no `handoff/HANDOFF_CURRENT.md`.

- **Vídeos do telão: peças compartilhadas (2026-11-09):** `components/mural-scenes/mural-clip-picker.js` (próximo clipe pronto de uma lista; usado pela cena `video` e pelos fundos), `mural-video-player.js` (`muralPlayVideo`: tocar, retentar quando o navegador pausa, cair para mudo se o som for bloqueado; `muralReleaseVideo`) e `mural-backdrop.js` (`withBackdrop(scene, { picker })`: `params.backdrop = { playlist }` põe um clipe mudo em laço e escurecido atrás de qualquer cena; sem clipe pronto a cena aparece normal). `mural.js` cria UM picker e injeta nos dois. Liberação por chave de dado (`PUC_VIDEO_CONFIG.public` em `data/puc-videos.js`, ligada às cenas por `enabled:`); `?cenas=` ignora só o `enabled` (`forcedScene` em `features/mural-playlist.js`); o telão baixa só os arquivos das listas de cenas ligadas (`muralVideosRepository.filesFor`). Codificação: `DevFestIA/tools/video/encode_clips.py` guiado por `cuts-*.json` (`defaults`, `segments`, `audio`). Testes: `tools/mural/puc-videos.test.js`, `tools/mural/playlist.test.js`, `tools/dom/mural-scenes.dom.test.js`.

## Fase 20 a 21 de novembro de 2026 (sessão 16, resumo técnico)

Chaves de liberação (todas em `docs/js/data/`, todas `true` em PROD ao fim da sessão; voltar a `false` esconde o recurso): `history-config.js` (`public`, `archivePublic`, `storyPublic`, `galleryVisible`, `scenePerPage`, `tour`), `anniversary.js` (`public`, `siteSeal.public`, `telaoSeal` com `public`, `hideOnTypes`, `hideOnIds`, `leftOnTypes`), `brand.js` (`TELAO_FOOTER_CONFIG.bracketsPublic`), `wallpapers.js` (faixa da home), `wall-config.js` (pergunta "primeiro DevFest"), `EVENT.lineupRevealed`. O telão é só produção: não existe `/DEV/telao.html`; recurso novo do telão nasce com a chave desligada e é ensaiado por URL.

Edição dos dados no Firestore: `CURRENT_EDITION = "2026"`; em modo DEV as coleções de atividade (check-ins, feedback, perguntas, sorteio, concurso, quadros) gravam em `2026-dev`, os dados de referência (inscritos, moderadores, mural) sempre em `2026`; `editionFor(coleção)` em `data/firebase-config.js`; páginas com `data-production-only` (telão, mural-controle, mural-fotos) ignoram DEV. Janela de horário das perguntas e do check-in (`windowEnforced`, `checkinLeadMinutes` 10, `checkinTailMinutes` 600) nas regras e no cliente. Limpeza de teste: workflow `purge-test-data.yml` (`confirm=APAGAR`, recusa PROD a partir do início do evento).

Quiz: `data/quiz.js` (perguntas por assunto, `QUIZ_SCORING`), `data/talk-topics.js` (assuntos por primeiro palestrante, o principal primeiro; `topicPositionWeights [1, 0.5]`), `features/quiz-scoring.js` (`scoreQuiz`, `scoreTalks`, `rankTracks`, `pickAgenda`).

História (`docs/js/data/history.js` é a fonte): `HISTORY_PHOTOS` (cada foto: `id`, `file`, `alt`, `event`, `year`, `kind` devfest|outros, `archive`, `hd`, `fit`, `credit`), `HISTORY_MILESTONES` (marco com `photo` ou `badge`), `HISTORY_MOSAIC` (ordenada por `historyChronologicalIds` + `HISTORY_EVENT_DATES`), `HISTORY_HIGHLIGHTS` (destaques do telão), `HISTORY_TEXTS`, `historyReleased(item, showArchive)`. Página: `historia.html` + `DEV/historia.html`, `pages/historia.js`, `components/history.js`, `features/history.js` (`initHistory` com filtro por tipo de evento), `features/history-story.js` (regras puras: `balancedChunks`, `historyEventGroups`, `historyPages`, `historyTourSteps`, `historyMilestoneItems`), foto ampliada por `components/lightbox.js` + `features/lightbox.js` (reusa `components/modal.js`). Telão: cena `type: "history"` com `params.view` (`mosaico`, `evento`, `marco`, `destaque`, `completa`) em `components/mural-scenes/mural-history-scene.js` e `mural-history-views.js`; a volta completa troca de passo por `deps.schedule`. Fotos: `assets/img/historia/*.webp` (1280 px) e `hd/` (1920 px); o álbum original do Renato não está no repo.

Selo de aniversário: `components/anniversary-badge.js` (pílula + `anniversarySealLinkMarkup`), `components/anniversary-seal.js` (SVG do medalhão em cores do Google, usado no site e no telão), `features/anniversary.js` (`initAnniversaryBadge`, `showAnniversarySeal`, `showAnniversaryBadge`), `features/anniversary-seal.js` (telão: `sealVisibleFor`, `sealSideFor`, `initAnniversarySeal`); todo cabeçalho de página carrega os 6 scripts (o teste `page-scripts` exige). Rodapé do telão: `components/mural-chrome.js` (`muralFooterMarkup` com `bracketsSrc`), logo em `assets/brand/gdg-brackets.svg` (redesenhado).

Mascote: o nome é só "Gumble" em texto; arquivos e ids internos mantêm "gumbleton" (`assets/img/gumbleton.png`, `mural-art-gumbleton.webp`, id `arte-gumbleton`).

Testes de tela novos: `history.dom`, `history-story.dom`, `lightbox.dom`, `anniversary.dom`, `anniversary-seal.dom`, `mural-footer-logos.dom`, `edition` (em `tools/edition/`). Comando: `node --test --test-force-exit --test-concurrency=2 DevFestIA/tools/dom/*.test.js DevFestIA/tools/mural/*.test.js DevFestIA/tools/i18n/*.test.js DevFestIA/tools/quiz/*.test.js DevFestIA/tools/edition/*.test.js` (alguns arquivos só falham em paralelo: rodar sozinho).

## Documentation upkeep (standing directive)

Documentation must stay in sync with the real state of the repo, not
just with what a past session remembers. After any change with
architectural, functional, or data-state impact:

1. Check whether it changed something described in this file
   (architecture, file list, design decisions) — update it if so.
2. Update `handoff/HANDOFF_CURRENT.md` with what changed.
3. If in doubt whether docs are stale, cross-check against
   `git log`/`git status`, not against memory of a previous session.

See `project-docs/Continuidade.md` for the full rule.

## Fotos do telão com aprovação (sessão 17, 23 de novembro de 2026)

- **Regra:** álbum com `approval: true` (`data/mural-albums.js`; hoje só o `ao-vivo`) só mostra no telão a foto que o moderador APROVOU. Os outros álbuns seguem como antes (entram sozinhos, o moderador pode tirar do ar).
- **Dados:** `mural-approved/<álbum>` (documento com `ids`, até 500; regras iguais às do `mural-hidden`: o telão lê pelo id, só o moderador grava, ninguém lista nem apaga; coleção de dado de referência, edição de produção). `mural-hidden` guarda as recusadas e as tiradas do ar. Foto visível = aprovada E não escondida.
- **Telão:** nova fonte `approved` em `data/mural-sources.js` (uma escuta por álbum com aprovação, `window.muralApprovedRepository`), `albumVisiblePhotos` (puro, em `components/mural-scenes/mural-album-scene.js`) usado pela cena e pelo aviso de foto nova; `bind.renotify` refaz o aviso quando a lista de aprovadas muda; sem a lista a cena não aparece.
- **Admin > Fotos:** `components/mural-photo-moderation.js` (`photoApprovalGroups`, abas Pendentes, No ar e Fora do ar) e `features/mural-photo-moderation.js` (aprovar, recusar, tirar do ar, voltar ao ar, aprovar todas as pendentes); cartão "Fotos do telão" da visão geral mostra quantas esperam.
- **Publicação:** as regras do Firestore precisam ser publicadas à parte (não sobem pelo CI).

## Convite para o álbum ao vivo no site (sessão 17, 23 de novembro de 2026)

- **O quê:** botão "Mande sua foto" que leva ao convite do álbum colaborativo `ao-vivo` pelo intermediário (`<albums.proxyUrl>/join/ao-vivo`, `data/mural-config.js`): o link do álbum nunca entra no site. Três lugares: cartão na home, faixa na grade e link no bloco "Check-in feito" da palestra (parâmetro `photoInvite` de `initFeedbackFlow` e de `initTalkFeedback`, vazio por padrão).
- **Dado:** `data/photo-invite.js` (`PHOTO_INVITE`: `public`, `open`, `albumId`, `window`; `PHOTO_INVITE_TEXTS`). Textos traduzidos em `i18n/en.js` e registrados em `LOCALIZED_DATASETS` (`app.js`). O texto só promete a moderação, não o telão. Os três textos avisam que para enviar fotos é preciso o app Google Fotos (o do cartão também cita a conta Google).
- **Regra:** `photoInvitePhase(now, config, { devMode })` em `features/photo-invite-window.js` (pura, dual): `open: false` fecha sempre; modo DEV abre sempre; `public: false` fecha em produção (`isReleased`); senão vale a janela (hoje 28/11 07:30 até 29/11 00:00, fuso do evento). `photoInviteHref` monta o endereço; sem intermediário não há convite.
- **Peças:** `features/photo-invite.js` (`createPhotoInvite`, `defaultPhotoInvite`), `components/photo-invite.js` (cartão, faixa, link), `css/photo-invite.css`, `features/invite-slot.js` (`initInviteSlot`: espaço que some e volta sozinho; o cartão do mural de recados usa o mesmo). `grade.html` precisa de `features/scheduler.js` por causa do `initInviteSlot`.
- **Liberado em PRODUÇÃO (2026-11-24, pedido do Renato):** `public: true`. Em produção o convite só aparece de 28/11 07:30 até 29/11 00:00 (relógio do aparelho); antes e depois some sozinho. Fechar na hora: `open: false` e subir o `?v=`.

## Moderadores: convite e quem já entrou (2026-11-26)

Na seção Moderadores do admin (liberado em PROD em 2026-11-26; `invite.public` em `data/admin-sections.js`): "Convidar" abre o Gmail com o convite pronto (o site não envia e-mail) e a lista mostra quem já entrou em alguma tela de moderação (coleção `moderator-seen`, o moderador grava o próprio acesso, só o dono lê). Precisa das regras do Firestore publicadas.
