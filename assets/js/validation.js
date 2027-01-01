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
    var requiredInputs = Array.from(form.querySelectorAll("[required]"));
    var checkboxGroups = {};

    requiredInputs.forEach(function (input) {
      if (input.type === "checkbox") {
        checkboxGroups[input.name] = Array.from(form.querySelectorAll('[name="' + input.name + '"]')).filter(function (groupInput) {
          return groupInput.type === "checkbox";
        });
        checkboxGroups[input.name].forEach(clearError);
      } else {
        clearError(input);
      }

      if (input.type !== "checkbox" && !input.value.trim()) {
        setError(input, "Ce champ est obligatoire.");
        valid = false;
      }
    });

    Object.keys(checkboxGroups).forEach(function (name) {
      var group = checkboxGroups[name];
      var checked = group.some(function (input) {
        return input.checked;
      });

      if (!checked) {
        setError(group[0], "Selectionnez au moins une option.");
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
