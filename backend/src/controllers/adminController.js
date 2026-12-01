const { query } = require('../db/pool');
const ApiError = require('../utils/ApiError');
const { toPublicBooking } = require('./bookingController');

const listBookings = async (req, res) => {
  const { rows } = await query(
    `SELECT b.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
     FROM bookings b JOIN users u ON u.id = b.user_id
     ORDER BY (b.payment_status = 'reported') DESC, b.booking_date DESC, b.start_minute DESC
     LIMIT 200`
  );
  res.json({
    success: true,
    bookings: rows.map((booking) => ({
      ...toPublicBooking(booking),
      paymentStatus: booking.payment_status,
      customerName: booking.customer_name,
      customerEmail: booking.customer_email,
      customerPhone: booking.customer_phone,
    })),
  });
};

const updatePaymentStatus = async (req, res) => {
  const { paymentStatus } = req.body;
  const { rows } = await query(
    `UPDATE bookings
     SET payment_status = $1,
         payment_verified_at = CASE WHEN $1 = 'verified' THEN NOW() ELSE NULL END,
         payment_verified_by = CASE WHEN $1 = 'verified' THEN $2 ELSE NULL END
     WHERE id = $3
     RETURNING *`,
    [paymentStatus, req.user.id, req.params.id]
  );
  if (!rows[0]) throw new ApiError(404, 'Booking not found.');
  res.json({ success: true, booking: toPublicBooking(rows[0]), paymentStatus: rows[0].payment_status });
};

module.exports = { listBookings, updatePaymentStatus };
