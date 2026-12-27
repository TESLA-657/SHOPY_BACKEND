(function () {
  var form, steps, nextButtons, backButtons, progressBar, progressText;
  var currentStep = 0;

  function collectDraft() {
    var draft = Shopy.getDraft();
    var fields = form.querySelectorAll("[name]");
    fields.forEach(function (field) {
      if (field.type === "checkbox") {
        draft[field.name] = Shopy.getCheckedValues(form, field.name);
      } else if (field.type !== "radio" || field.checked) {
        draft[field.name] = field.value;
      }
    });
    Shopy.saveDraft(draft);
  }

  function restoreDraft() {
    var draft = Shopy.getDraft();
    Object.keys(draft).forEach(function (key) {
      var fields = form.querySelectorAll('[name="' + key + '"]');
      fields.forEach(function (field) {
        if (field.type === "checkbox" || field.type === "radio") {
          field.checked = Array.isArray(draft[key]) ? draft[key].includes(field.value) : draft[key] === field.value;
        } else {
          field.value = draft[key];
        }
      });
    });
  }

  function showStep(index) {
    currentStep = Math.max(0, Math.min(index, steps.length - 1));
    steps.forEach(function (step, i) {
      step.hidden = i !== currentStep;
    });
    var backButton = form.querySelector("[data-back]");
    var nextButton = form.querySelector("[data-next]");
    if (backButton) backButton.hidden = currentStep === 0;
    if (nextButton) nextButton.textContent = currentStep === steps.length - 1 ? "Voir le devis" : "Etape suivante";
    var percent = ((currentStep + 1) / steps.length) * 100;
    progressBar.style.width = percent + "%";
    progressBar.setAttribute("aria-valuenow", percent);
    progressText.textContent = "Etape " + (currentStep + 1) + " sur " + steps.length;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateDomainField() {
    var select = document.querySelector('[name="existingDomain"]');
    var field = document.querySelector('[data-existing-domain-address]');
    if (select && field) field.hidden = select.value !== "oui";
  }

  document.addEventListener("DOMContentLoaded", function () {
    form = document.querySelector("#projectForm");
    if (!form) return;

    steps = Array.from(form.querySelectorAll(".form-step"));
    nextButtons = form.querySelectorAll("[data-next]");
    backButtons = form.querySelectorAll("[data-back]");
    progressBar = document.querySelector("#formProgress");
    progressText = document.querySelector("#formProgressText");

    restoreDraft();
    updateDomainField();
    showStep(0);

    nextButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var step = steps[currentStep];
        if (!ShopyValidation.validateStep(step)) {
          var firstError = step.querySelector(".is-invalid");
          if (firstError) firstError.focus();
          return;
        }
        collectDraft();
        if (currentStep === steps.length - 1) {
          window.location.href = "devis.html";
        } else {
          showStep(currentStep + 1);
        }
      });
    });

    backButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        collectDraft();
        showStep(currentStep - 1);
      });
    });

    form.querySelectorAll("input, select, textarea").forEach(function (input) {
      input.addEventListener("input", function () {
        ShopyValidation.clearError(input);
        collectDraft();
      });
      input.addEventListener("change", function () {
        ShopyValidation.clearError(input);
        collectDraft();
        if (input.name === "existingDomain") updateDomainField();
      });
    });

    var offerCards = form.querySelectorAll(".offer-choice");
    offerCards.forEach(function (card) {
      card.addEventListener("change", function () {
        collectDraft();
      });
    });
  });
})();
