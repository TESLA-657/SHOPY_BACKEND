(function () {
  document.addEventListener("DOMContentLoaded", function () {
    var form = document.querySelector("#contractForm");
    if (!form) return;

    var downloadButton = document.querySelector("#downloadContract");
    if (downloadButton) {
      downloadButton.addEventListener("click", function () {
        window.print();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var read = form.querySelector('[name="readConditions"]');
      var submit = form.querySelector('[name="submitRequest"]');
      var name = form.querySelector('[name="acceptingName"]');
      var valid = true;

      [read, submit, name].forEach(function (input) {
        input.classList.remove("is-invalid");
      });

      if (!read.checked) {
        read.classList.add("is-invalid");
        valid = false;
      }
      if (!submit.checked) {
        submit.classList.add("is-invalid");
        valid = false;
      }
      if (!name.value.trim()) {
        name.classList.add("is-invalid");
        valid = false;
      }

      if (!valid) {
        var first = form.querySelector(".is-invalid");
        if (first) first.focus();
        return;
      }

      var draft = Shopy.getDraft();
      draft.acceptingName = name.value.trim();
      draft.readConditions = read.checked;
      draft.submitRequest = submit.checked;
      draft.contractVersion = window.SHOPY_CONFIG.contractVersion;
      draft.acceptanceStartedAt = new Date().toISOString();
      draft.requestId = draft.requestId || window.ShopySubmission.createRequestId();
      Shopy.saveDraft(draft);

      var submitButton = form.querySelector('[type="submit"]');
      submitButton.disabled = true;
      submitButton.textContent = "Transmission en cours...";

      window.ShopySubmission.submit(draft).then(function (result) {
        if (result && result.success) {
          draft.demoOnly = false;
          draft.dossierId = result.dossierId || "Envoi transmis";
          draft.notificationStatus = result.notificationStatus || "Enregistrement en cours";
          draft.transmissionConfirmed = true;
          Shopy.saveDraft(draft);
          alert("Votre demande a bien ete transmise. Numero de dossier : " + draft.dossierId + ".\nVous allez etre redirige vers la page de confirmation.");
          window.location.href = "confirmation.html";
        } else {
          submitButton.disabled = false;
          submitButton.textContent = "Envoyer ma demande";
          alert(result && result.message ? result.message : "La transmission a echoue. Veuillez reessayer.");
        }
      }).catch(function (error) {
        submitButton.disabled = false;
        submitButton.textContent = "Envoyer ma demande";
        alert("Une erreur est survenue lors de la transmission. Veuillez reessayer.");
      });
    });

    var acceptingName = form.querySelector('[name="acceptingName"]');
    if (acceptingName) {
      var draft = Shopy.getDraft();
      acceptingName.value = draft.acceptingName || draft.fullName || "";
    }
  });
})();
