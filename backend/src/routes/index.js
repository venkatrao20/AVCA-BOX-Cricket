const express = require('express');
const rateLimit = require('express-rate-limit');
const auth = require('../controllers/authController');
const booking = require('../controllers/bookingController');
const admin = require('../controllers/adminController');
const media = require('../controllers/mediaController');
const { requireAuth, optionalAuth, requireAdmin } = require('../middleware/auth');
const v = require('../validators');

const router = express.Router();

// Brute-force protection for login/register
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again in 15 minutes' },
});

router.get('/health', (req, res) => res.json({ success: true, status: 'ok' }));
router.get('/venue', booking.getVenue);

// Auth
router.post('/auth/register', authLimiter, v.registerRules, auth.register);
router.post('/auth/login', authLimiter, v.loginRules, auth.login);
router.post('/auth/password/forgot', authLimiter, v.requestPasswordResetRules, auth.requestPasswordReset);
router.post('/auth/password/reset', authLimiter, v.resetPasswordRules, auth.resetPassword);
router.get('/auth/me', requireAuth, auth.me);
router.put('/auth/profile', requireAuth, v.updateProfileRules, auth.updateProfile);
router.put('/auth/password', requireAuth, v.changePasswordRules, auth.changePassword);
router.post('/media/signature', requireAuth, v.uploadSignatureRules, media.signUpload);
router.put('/media/profile', requireAuth, media.updateAvatar);
router.get('/media', media.listPublished);

// Browse availability and quotes before signing in; creating a booking requires an account.
router.get('/bookings/availability', optionalAuth, v.availabilityRules, booking.getAvailability);
router.post('/bookings/quote', optionalAuth, v.quoteRules, booking.getQuote);
router.post('/bookings', requireAuth, v.createBookingRules, booking.createBooking);
router.get('/bookings/me', requireAuth, booking.getMyBookings);
router.patch('/bookings/:id/cancel', requireAuth, v.idParamRules, booking.cancelBooking);

router.get('/admin/bookings', requireAuth, requireAdmin, admin.listBookings);
router.patch('/admin/bookings/:id/payment', requireAuth, requireAdmin, v.idParamRules,
  (req, res, next) => {
    if (!['verified', 'rejected'].includes(req.body.paymentStatus)) {
      return res.status(422).json({ success: false, message: 'Payment status must be verified or rejected' });
    }
    return next();
  }, admin.updatePaymentStatus);
router.get('/admin/media', requireAuth, requireAdmin, media.listAdmin);
router.post('/admin/media', requireAuth, requireAdmin, v.mediaCreateRules, media.createMedia);
router.patch('/admin/media/:id', requireAuth, requireAdmin, v.idParamRules,
  (req, res, next) => {
    if (typeof req.body.isPublished !== 'boolean') {
      return res.status(422).json({ success: false, message: 'isPublished must be true or false' });
    }
    return next();
  }, media.setPublished);

module.exports = router;
