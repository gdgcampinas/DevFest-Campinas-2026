/**
 * Página: Sorteio. Cadastro (público, todo mundo) + roleta (área da organização, só moderador). Em construção:
 * `devOnly` no nav (SITE_PAGES) já esconde a aba fora do modo DEV; renderOrConstruction é a segunda camada,
 * pra quem cair direto na URL fora do DEV também ver "em breve" em vez do formulário de verdade.
 */
function initSorteio() {
  const reveal = initShell("sorteio");
  const syncConfig = registrationSyncConfigRepository.getAll();

  renderOrConstruction(reveal, document.getElementById("raffleSection"),
    () => {
      const signupEl = document.getElementById("raffleSignup");
      const { render } = initRaffleSignup(signupEl, { myRaffle: myRaffleRepository, myRaffleCheckin: myRaffleCheckinRepository, requireTicket: raffleConfigRepository.getAll().requireTicket, sync: createRegistrationSync({ syncUrl: syncConfig.url, waitMs: syncConfig.waitMs, pollMs: syncConfig.pollMs }) });
      render(signupEl);
      // a lista de teste (nomes do Time) é SÓ do modo DEV: em PROD, sem cadastro, a roleta fica vazia. `reveal` não serve aqui (o line-up já está liberado em PROD).
      initRaffleDraw(document.getElementById("raffleMod"), { devSeed: devLineupRequested() ? buildRaffleDevSeed(teamRepository.getAll()) : [], startInTelao: Boolean(getParam("telao")) });
    },
    t("raffle.soon", "O sorteio será liberado em breve."));
}

initSorteio();
