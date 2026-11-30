// Client-side validation - mirrors the rules enforced by the Express API

export const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_REGEX = /^[A-Za-z][A-Za-z .']*[A-Za-z.]$/;
const TEAM_REGEX = /^[A-Za-z0-9 .'&-]+$/;

export const cleanPhone = (value = '') => {
  let digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
};

export const validateName = (v = '') => {
  const name = v.trim();
  if (!name) return 'Full name is required';
  if (name.length < 3 || name.length > 60) return 'Full name must be 3-60 characters';
  if (!NAME_REGEX.test(name)) return 'Use only letters, spaces, dots and apostrophes';
  return null;
};

export const validateEmail = (v = '') => {
  const email = v.trim();
  if (!email) return 'Email is required';
  if (email.length > 120 || !EMAIL_REGEX.test(email)) return 'Enter a valid email address';
  return null;
};

export const validatePhone = (v = '') => {
  const phone = cleanPhone(v);
  if (!phone) return 'Mobile number is required';
  if (!PHONE_REGEX.test(phone)) return 'Enter a valid 10-digit Indian mobile number';
  return null;
};

export const passwordChecks = (pw = '') => [
  { label: '8+ characters', ok: pw.length >= 8 && pw.length <= 64 },
  { label: 'Uppercase letter', ok: /[A-Z]/.test(pw) },
  { label: 'Lowercase letter', ok: /[a-z]/.test(pw) },
  { label: 'Number', ok: /\d/.test(pw) },
  { label: 'Special character', ok: /[^A-Za-z0-9]/.test(pw) },
];

export const validatePassword = (pw = '', label = 'Password') => {
  if (!pw) return `${label} is required`;
  if (passwordChecks(pw).some((c) => !c.ok)) {
    return `${label} needs 8+ chars with uppercase, lowercase, number & special character`;
  }
  return null;
};

export const validateIdentifier = (v = '') => {
  const value = v.trim();
  if (!value) return 'Email or mobile number is required';
  if (value.includes('@')) return validateEmail(value);
  return PHONE_REGEX.test(cleanPhone(value)) ? null : 'Enter a valid email or 10-digit mobile number';
};

export const validateRegister = (f) => {
  const errors = {
    fullName: validateName(f.fullName),
    email: validateEmail(f.email),
    phone: validatePhone(f.phone),
    password: validatePassword(f.password),
    confirmPassword: !f.confirmPassword
      ? 'Please confirm your password'
      : f.confirmPassword !== f.password
        ? 'Passwords do not match'
        : null,
    terms: f.acceptTerms ? null : 'Please accept the venue rules to continue',
  };
  return stripEmpty(errors);
};

export const validateLogin = (f) =>
  stripEmpty({
    identifier: validateIdentifier(f.identifier),
    password: f.password ? null : 'Password is required',
  });

export const validateBooking = (f) =>
  stripEmpty({
    startTime: f.startTime ? null : 'Please pick a start time',
    groupType: f.groupType ? null : 'Select who you are playing with',
    playersCount:
      !f.playersCount || f.playersCount < 2 || f.playersCount > 24 ? 'Players must be between 2 and 24' : null,
    teamName:
      f.teamName && (f.teamName.trim().length < 2 || f.teamName.trim().length > 40)
        ? 'Team name must be 2-40 characters'
        : f.teamName && !TEAM_REGEX.test(f.teamName.trim())
          ? 'Team name contains invalid characters'
          : null,
  });

export const stripEmpty = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v));
