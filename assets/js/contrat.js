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
        if (result.success && result.dossierId) {
          draft.demoOnly = false;
          draft.dossierId = result.dossierId;
          draft.notificationStatus = result.notificationStatus || "inconnu";
          draft.transmissionConfirmed = true;
          Shopy.saveDraft(draft);
          window.location.href = "confirmation.html";
          return;
        }

        submitButton.disabled = false;
        submitButton.textContent = "Reessayer la transmission";
        var message = document.querySelector("#submissionStatus");
        if (!message) {
          message = document.createElement("div");
          message.id = "submissionStatus";
          message.className = "alert alert-warning mt-3";
          form.appendChild(message);
        }
        message.textContent = result.message || "La transmission n'a pas pu etre confirmee.";
      });
    });

    var acceptingName = form.querySelector('[name="acceptingName"]');
    if (acceptingName) {
      var draft = Shopy.getDraft();
      acceptingName.value = draft.acceptingName || draft.fullName || "";
    }
  });
})();
