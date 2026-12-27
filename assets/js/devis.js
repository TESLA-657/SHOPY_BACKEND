(function () {
  function escapeText(value) {
    var element = document.createElement("span");
    element.textContent = value == null ? "" : value;
    return element.innerHTML;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var quoteRoot = document.querySelector("#quoteDocument");
    if (!quoteRoot) return;

    var draft = Shopy.getDraft();
    var quote = Shopy.calculateQuote(draft);
    var date = new Date();

    if (!quote.offer) {
      quoteRoot.innerHTML = '<div class="alert alert-warning">Aucune offre n\'a ete selectionnee. <a href="formulaire.html">Revenir au formulaire</a>.</div>';
      return;
    }

    var optionRows = quote.optionLines.length
      ? quote.optionLines.map(function (option) {
          return '<tr><td>' + escapeText(option.name) + (option.external ? ' <small>(depense tierce possible)</small>' : "") + '</td><td class="text-end">' + Shopy.formatGNF(option.price) + '</td></tr>';
        }).join("")
      : '<tr><td>Aucune option supplementaire</td><td class="text-end">0 GNF</td></tr>';

    var provisionalId = "SIM-" + String(date.getFullYear()) + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");

    quoteRoot.innerHTML =
      '<div class="quote-header">' +
        '<div><strong>SHOPY</strong><br><small>Portail de creation de sites web</small></div>' +
        '<div class="text-end"><strong>Devis estimatif</strong><br><small>' + escapeText(provisionalId) + '</small></div>' +
      '</div>' +
      '<p class="estimate-notice">Proposition estimative - sous reserve de validation par SHOPY.</p>' +
      '<div class="row g-3 mb-4">' +
        '<div class="col-md-6"><h2>Client</h2><p>' + escapeText(draft.fullName || "Non renseigne") + '<br>' + escapeText(draft.company || "Vendeur ou entreprise independante") + '<br>' + escapeText(draft.phone || "") + '<br>' + escapeText(draft.email || "") + '</p></div>' +
        '<div class="col-md-6"><h2>Projet</h2><p>' + escapeText(draft.city || "") + ', ' + escapeText(draft.country || "Guinee") + '<br>' + escapeText(draft.activityDescription || "Description non renseignee") + '</p></div>' +
      '</div>' +
      '<h2>Offre selectionnee</h2>' +
      '<table class="table"><tbody>' +
        '<tr><td><strong>' + escapeText(quote.offer.name) + '</strong><br><small>' + escapeText(quote.offer.summary) + '</small></td><td class="text-end">' + Shopy.formatGNF(quote.offerPrice) + '</td></tr>' +
        optionRows +
        '<tr><th>Total estimatif</th><th class="text-end">' + Shopy.formatGNF(quote.total) + '</th></tr>' +
        '<tr><td>Acompte indicatif - 50 %</td><td class="text-end">' + Shopy.formatGNF(quote.deposit) + '</td></tr>' +
        '<tr><td>Solde indicatif - 50 %</td><td class="text-end">' + Shopy.formatGNF(quote.balance) + '</td></tr>' +
      '</tbody></table>' +
      '<div class="quote-note"><strong>Delai estimatif :</strong> a confirmer apres reception des contenus et validation du perimetre.</div>' +
      '<div class="quote-note">Les options marquees comme dependances tierces ne sont pas automatiquement incluses ou gratuites.</div>';

    var printButton = document.querySelector("#printQuote");
    if (printButton) printButton.addEventListener("click", function () { window.print(); });
  });
})();
