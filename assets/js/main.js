(function () {
  function formatGNF(amount) {
    return new Intl.NumberFormat("fr-FR").format(amount) + " GNF";
  }

  function getDraft() {
    try {
      return JSON.parse(sessionStorage.getItem("shopyDraft")) || {};
    } catch (_) {
      return {};
    }
  }

  function saveDraft(draft) {
    sessionStorage.setItem("shopyDraft", JSON.stringify(draft));
  }

  function getCheckedValues(form, name) {
    return Array.from(form.querySelectorAll('[name="' + name + '"]:checked')).map(function (input) {
      return input.value;
    });
  }

  function calculateQuote(draft) {
    var config = window.SHOPY_CONFIG;
    var offer = config.offers[draft.offerId] || null;
    var offerPrice = offer ? offer.price : 0;
    var selectedOptions = draft.options || [];
    var optionLines = selectedOptions.map(function (id) {
      return config.options[id] ? config.options[id] : null;
    }).filter(Boolean);
    var optionsPrice = optionLines.reduce(function (sum, option) {
      return sum + option.price;
    }, 0);
    var total = offerPrice + optionsPrice;

    return {
      offer: offer,
      optionLines: optionLines,
      offerPrice: offerPrice,
      optionsPrice: optionsPrice,
      total: total,
      deposit: Math.round(total * 0.5),
      balance: total - Math.round(total * 0.5)
    };
  }

  window.Shopy = {
    formatGNF: formatGNF,
    getDraft: getDraft,
    saveDraft: saveDraft,
    getCheckedValues: getCheckedValues,
    calculateQuote: calculateQuote
  };

  document.addEventListener("DOMContentLoaded", function () {
    var year = document.querySelector("[data-current-year]");
    if (year) year.textContent = new Date().getFullYear();

    var demoLabel = document.querySelectorAll("[data-demo-label]");
    demoLabel.forEach(function (element) {
      element.textContent = "Demonstration statique - aucune donnees reelle n'est envoyee";
    });

    var menuButton = document.querySelector(".navbar-toggler");
    if (menuButton) {
      menuButton.addEventListener("click", function () {
        var target = document.querySelector(menuButton.getAttribute("data-bs-target"));
        if (target) target.classList.toggle("show");
      });
    }
  });
})();
