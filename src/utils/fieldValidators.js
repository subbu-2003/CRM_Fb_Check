// ✅ Reusable Phone Validator
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export const getPhoneInputHandlers = ({
  form,
  setPhoneError,
  setPhoneChecked,
  setValidating,
  validateFn,
}) => ({
  onBlur: (e) => {
    const val = e.target.value.replace(/\D/g, "");
    if (val.length === 10) {
      setTimeout(() => validateFn(val), 100);
    }
  },
  onChange: (e) => {
    const val = e.target.value.replace(/\D/g, "");
    form.setFields([{ name: "phoneNumber", value: val, errors: [] }]);

    setPhoneError("");
    setPhoneChecked(false);

    if (val.length === 10) {
      validateFn(val);
    }
  }});

// ✅ Reusable Email Validator
export const getEmailInputHandlers = ({
  form,
  setEmailError,
  setEmailChecked,
  validateFn,
}) => ({
  onBlur: (e) => {
    const val = e.target.value.trim();

    if (!val) return;

    if (EMAIL_REGEX.test(val)) {
      validateFn(val);
    } else {
      setEmailError("Enter a valid email address");
      form.setFields([
        { name: "email", errors: ["Enter a valid email address"] },
      ]);
    }
  },

  onChange: (e) => {
    const val = e.target.value.trim();

    setEmailError("");
    setEmailChecked(false);
    form.setFields([{ name: "email", errors: [] }]);

    clearTimeout(window._emailDebounce);

    if (!EMAIL_REGEX.test(val)) return;

    window._emailDebounce = setTimeout(() => {
      validateFn(val);
    }, 800);
  },
});