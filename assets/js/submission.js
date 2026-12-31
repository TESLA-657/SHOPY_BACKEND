(function () {
  var pendingRequestId = null;
  var pendingIframe = null;

  function createRequestId() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return "REQ-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
  }

  function isAllowedOrigin(origin) {
    var configuredOrigins = window.SHOPY_CONFIG.backend.allowedOrigins || [];
    if (configuredOrigins.includes(origin)) return true;

    try {
      var url = new URL(origin);
      return url.protocol === "https:" &&
        (url.hostname === "script.googleusercontent.com" ||
         url.hostname.endsWith(".script.googleusercontent.com"));
    } catch (_) {
      return false;
    }
  }

  function submit(payload) {
    var config = window.SHOPY_CONFIG.backend;
    if (!config.url) {
      return Promise.resolve({
        success: false,
        code: "BACKEND_NOT_CONFIGURED",
        message: "La transmission n'est pas encore configuree. Vos informations n'ont pas ete envoyees."
      });
    }

    var allowedParentOrigin = config.githubPagesOrigin;
    var isLocalTest = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.protocol === "file:";
    if (allowedParentOrigin && !isLocalTest && window.location.origin !== allowedParentOrigin) {
      return Promise.resolve({
        success: false,
        code: "INVALID_PARENT_ORIGIN",
        message: "Cette page ne correspond pas a l'origine autorisee pour transmettre la demande."
      });
    }

    pendingRequestId = payload.requestId || createRequestId();
    payload.requestId = pendingRequestId;

    return new Promise(function (resolve) {
      var iframe = document.createElement("iframe");
      iframe.name = "shopySubmissionIframe";
      iframe.hidden = true;
      iframe.title = "Transmission SHOPY";
      document.body.appendChild(iframe);
      pendingIframe = iframe;

      var timeout = window.setTimeout(function () {
        cleanup(false);
        resolve({
          success: false,
          code: "NETWORK_TIMEOUT",
          message: "La confirmation du serveur prend plus de temps que prevu. Verifiez vos demandes avant d'en soumettre une nouvelle."
        });
      }, 60000);

      function cleanup(removeIframe) {
        window.clearTimeout(timeout);
        window.removeEventListener("message", handleMessage);
        if (removeIframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
        pendingIframe = null;
      }

      function handleMessage(event) {
        if (!pendingIframe) return;

        if (!isAllowedOrigin(event.origin)) return;

        var message;
        try {
          message = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        } catch (_) {
          return;
        }
        if (!message || message.type !== "shopy_submission_result") return;
        if (message.requestId && message.requestId !== pendingRequestId) return;

        cleanup(true);
        resolve(message.result);
      }

      window.addEventListener("message", handleMessage);

      var form = document.createElement("form");
      form.method = "POST";
      form.action = config.url;
      form.target = iframe.name;
      form.style.display = "none";
      form.enctype = "application/x-www-form-urlencoded";

      var input = document.createElement("input");
      input.type = "hidden";
      input.name = "payload";
      input.value = JSON.stringify(payload);
      form.appendChild(input);
      document.body.appendChild(form);
      form.submit();
      form.remove();
    });
  }

  window.ShopySubmission = { submit: submit, createRequestId: createRequestId };
})();
