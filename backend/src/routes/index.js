const express = require('express');
const rateLimit = require('express-rate-limit');
const auth = require('../controllers/authController');
const booking = require('../controllers/bookingController');
const { requireAuth } = require('../middleware/auth');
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
router.get('/auth/me', requireAuth, auth.me);
router.put('/auth/profile', requireAuth, v.updateProfileRules, auth.updateProfile);
router.put('/auth/password', requireAuth, v.changePasswordRules, auth.changePassword);

// Bookings (all protected)
router.get('/bookings/availability', requireAuth, v.availabilityRules, booking.getAvailability);
router.post('/bookings/quote', requireAuth, v.quoteRules, booking.getQuote);
router.post('/bookings', requireAuth, v.createBookingRules, booking.createBooking);
router.get('/bookings/me', requireAuth, booking.getMyBookings);
router.patch('/bookings/:id/cancel', requireAuth, v.idParamRules, booking.cancelBooking);

module.exports = router;
