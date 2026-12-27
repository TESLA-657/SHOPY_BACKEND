(function () {
  function setError(input, message) {
    input.classList.add("is-invalid");
    var container = input.closest(".field-group") || input.parentElement;
    var error = container.querySelector(".invalid-feedback");
    if (error) error.textContent = message;
  }

  function clearError(input) {
    input.classList.remove("is-invalid");
  }

  function isPhone(value) {
    return /^[+\d][\d\s().-]{7,19}$/.test(value);
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function validateRequired(form) {
    var valid = true;
    form.querySelectorAll("[required]").forEach(function (input) {
      clearError(input);
      if (input.type === "checkbox" && !input.checked) {
        setError(input, "Cette confirmation est obligatoire.");
        valid = false;
      } else if (input.type !== "checkbox" && !input.value.trim()) {
        setError(input, "Ce champ est obligatoire.");
        valid = false;
      }
    });
    return valid;
  }

  function validateStep(step) {
    var valid = true;
    var inputs = step.querySelectorAll("input, select, textarea");

    if (!validateRequired(step)) valid = false;

    inputs.forEach(function (input) {
      clearError(input);
      if (!input.value) return;
      if (input.type === "tel" && !isPhone(input.value)) {
        setError(input, "Saisissez un numero WhatsApp ou telephone valide.");
        valid = false;
      }
      if (input.type === "email" && input.value && !isEmail(input.value)) {
        setError(input, "Saisissez une adresse email valide.");
        valid = false;
      }
    });

    return valid;
  }

  window.ShopyValidation = {
    setError: setError,
    clearError: clearError,
    validateStep: validateStep
  };
})();
