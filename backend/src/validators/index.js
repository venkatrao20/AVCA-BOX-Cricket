const { body, param, query, validationResult } = require('express-validator');
const config = require('../config');
const { isRealDate, nowInVenue, addDays } = require('../utils/time');

const PLAYER_ROLES = ['batsman', 'bowler', 'all_rounder', 'wicket_keeper'];
const GROUP_TYPES = ['friends', 'family', 'corporate'];
const NAME_REGEX = /^[A-Za-z][A-Za-z .']*[A-Za-z.]$/;
const PHONE_REGEX = /^[6-9]\d{9}$/; // Indian mobile number
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):(00|30)$/;

/** Accepts "+91 98765 43210", "098765-43210" etc. and keeps the 10 digit number */
const sanitizePhone = (value) => {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
};

/** Sends 422 with field errors if any validator failed. */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const seen = new Set();
  const errors = [];
  for (const e of result.array()) {
    if (e.type === 'field' && !seen.has(e.path)) {
      seen.add(e.path);
      errors.push({ field: e.path, message: e.msg });
    }
  }
  return res.status(422).json({ success: false, message: errors[0]?.message || 'Validation failed', errors });
};

const fullNameRule = (chain) =>
  chain
    .trim()
    .notEmpty().withMessage('Full name is required').bail()
    .isLength({ min: 3, max: 60 }).withMessage('Full name must be 3-60 characters').bail()
    .matches(NAME_REGEX).withMessage('Full name can contain only letters, spaces, dots and apostrophes');

const phoneRule = (chain) =>
  chain
    .customSanitizer(sanitizePhone)
    .notEmpty().withMessage('Mobile number is required').bail()
    .matches(PHONE_REGEX).withMessage('Enter a valid 10-digit Indian mobile number');

const strongPassword = (field, label) =>
  body(field)
    .isString().withMessage(`${label} is required`).bail()
    .notEmpty().withMessage(`${label} is required`).bail()
    .matches(PASSWORD_REGEX)
    .withMessage(`${label} must be 8-64 characters with uppercase, lowercase, number and special character`);

const registerRules = [
  fullNameRule(body('fullName')),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required').bail()
    .isEmail().withMessage('Enter a valid email address').bail()
    .isLength({ max: 120 }).withMessage('Email is too long')
    .customSanitizer((v) => v.toLowerCase()),
  phoneRule(body('phone')),
  strongPassword('password', 'Password'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
  body('playerRole')
    .optional({ values: 'falsy' })
    .isIn(PLAYER_ROLES).withMessage('Choose a valid player role'),
  validate,
];

const loginRules = [
  body('identifier')
    .trim()
    .notEmpty().withMessage('Email or mobile number is required').bail()
    .custom((value) => {
      if (value.includes('@')) {
        if (!/^\S+@\S+\.\S+$/.test(value)) throw new Error('Enter a valid email address');
      } else if (!PHONE_REGEX.test(sanitizePhone(value))) {
        throw new Error('Enter a valid email or 10-digit mobile number');
      }
      return true;
    }),
  body('password').isString().notEmpty().withMessage('Password is required'),
  validate,
];

const updateProfileRules = [
  fullNameRule(body('fullName').optional()),
  phoneRule(body('phone').optional()),
  body('playerRole').optional().isIn(PLAYER_ROLES).withMessage('Choose a valid player role'),
  validate,
];

const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  strongPassword('newPassword', 'New password'),
  body('newPassword')
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('New password must be different from the current password'),
  validate,
];

const requestPasswordResetRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email address')
    .isLength({ max: 120 }).withMessage('Email is too long')
    .customSanitizer((value) => value.toLowerCase()),
  validate,
];

const resetPasswordRules = [
  body('token').isString().isLength({ min: 64, max: 64 }).withMessage('Enter the reset code from your email'),
  strongPassword('newPassword', 'New password'),
  validate,
];

const bookingDateRule = (chain) =>
  chain
    .trim()
    .notEmpty().withMessage('Date is required').bail()
    .custom((value) => {
      if (!isRealDate(value)) throw new Error('Date must be a valid date in YYYY-MM-DD format');
      const today = nowInVenue().date;
      if (value < today) throw new Error('Date cannot be in the past');
      if (value > addDays(today, config.pricing.maxAdvanceDays)) {
        throw new Error(`Bookings open only ${config.pricing.maxAdvanceDays} days in advance`);
      }
      return true;
    });

const durationRule = (chain) =>
  chain
    .notEmpty().withMessage('Duration is required').bail()
    .isInt().withMessage('Duration must be a number of minutes').bail()
    .toInt()
    .isIn(config.pricing.allowedDurations)
    .withMessage(`Duration must be one of ${config.pricing.allowedDurations.join(', ')} minutes`);

const availabilityRules = [
  bookingDateRule(query('date')),
  durationRule(query('duration').default(60)),
  validate,
];

const quoteRules = [
  bookingDateRule(body('date')),
  body('startTime')
    .trim()
    .notEmpty().withMessage('Start time is required').bail()
    .matches(TIME_REGEX).withMessage('Start time must be HH:MM on a 30 minute boundary'),
  durationRule(body('durationMinutes')),
];

const createBookingRules = [
  ...quoteRules,
  body('groupType')
    .notEmpty().withMessage('Select who you are playing with').bail()
    .isIn(GROUP_TYPES).withMessage('Group type must be friends, family or corporate'),
  body('playersCount')
    .notEmpty().withMessage('Number of players is required').bail()
    .isInt({ min: 2, max: 24 }).withMessage('Players must be between 2 and 24')
    .toInt(),
  body('teamName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 40 }).withMessage('Team name must be 2-40 characters').bail()
    .matches(/^[A-Za-z0-9 .'&-]+$/).withMessage('Team name contains invalid characters'),
  body('paymentConfirmed')
    .custom((value) => value === true)
    .withMessage('Confirm that you completed the QR payment'),
  validate,
];

const idParamRules = [
  param('id').isInt({ min: 1 }).withMessage('Invalid booking id').toInt(),
  validate,
];

const mediaCreateRules = [
  body('url').isURL({ protocols: ['https'], require_protocol: true }).withMessage('Upload a valid secure media URL'),
  body('resourceType').isIn(['image', 'video']).withMessage('Choose an image or video'),
  body('title').trim().isLength({ min: 1, max: 80 }).withMessage('Title must be 1-80 characters'),
  validate,
];

const uploadSignatureRules = [
  body('purpose').isIn(['avatar', 'venue']).withMessage('Choose a supported upload purpose'),
  body('resourceType').isIn(['image', 'video']).withMessage('Choose an image or video'),
  validate,
];

module.exports = {
  registerRules,
  loginRules,
  updateProfileRules,
  changePasswordRules,
  requestPasswordResetRules,
  resetPasswordRules,
  availabilityRules,
  quoteRules: [...quoteRules, validate],
  createBookingRules,
  idParamRules,
  mediaCreateRules,
  uploadSignatureRules,
  sanitizePhone,
  PLAYER_ROLES,
  GROUP_TYPES,
};
