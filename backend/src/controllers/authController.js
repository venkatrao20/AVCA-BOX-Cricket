const bcrypt = require('bcryptjs');
const { query } = require('../db/pool');
const { signToken } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sanitizePhone } = require('../validators');

const SALT_ROUNDS = 12;

const toPublicUser = (u) => ({
  id: u.id,
  fullName: u.full_name,
  email: u.email,
  phone: u.phone,
  playerRole: u.player_role,
  createdAt: u.created_at,
});

const register = async (req, res) => {
  const { fullName, email, phone, password, playerRole } = req.body;

  // Friendly duplicate check (DB unique constraints are the final guard)
  const existing = await query('SELECT email, phone FROM users WHERE email = $1 OR phone = $2', [email, phone]);
  const errors = [];
  if (existing.rows.some((r) => r.email === email)) {
    errors.push({ field: 'email', message: 'This email is already registered' });
  }
  if (existing.rows.some((r) => r.phone === phone)) {
    errors.push({ field: 'phone', message: 'This mobile number is already registered' });
  }
  if (errors.length) throw new ApiError(409, errors[0].message, errors);

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, player_role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, full_name, email, phone, player_role, created_at`,
    [fullName, email, phone, passwordHash, playerRole || 'all_rounder']
  );

  const user = rows[0];
  res.status(201).json({
    success: true,
    message: 'Account created successfully. Welcome to AVCA!',
    token: signToken(user),
    user: toPublicUser(user),
  });
};

const login = async (req, res) => {
  const { identifier, password } = req.body;
  const isEmail = identifier.includes('@');
  const value = isEmail ? identifier.toLowerCase() : sanitizePhone(identifier);

  const { rows } = await query(
    `SELECT * FROM users WHERE ${isEmail ? 'email' : 'phone'} = $1`,
    [value]
  );
  const user = rows[0];
  // Same message for unknown user and wrong password (don't leak which accounts exist)
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new ApiError(401, 'Invalid email/mobile number or password');
  }

  res.json({
    success: true,
    message: `Welcome back, ${user.full_name.split(' ')[0]}!`,
    token: signToken(user),
    user: toPublicUser(user),
  });
};

const me = async (req, res) => {
  const stats = await query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'confirmed')::int AS total_bookings,
       COALESCE(SUM(paid_minutes + bonus_minutes) FILTER (WHERE status = 'confirmed'), 0)::int AS total_minutes
     FROM bookings WHERE user_id = $1`,
    [req.user.id]
  );
  res.json({
    success: true,
    user: toPublicUser(req.user),
    stats: {
      totalBookings: stats.rows[0].total_bookings,
      totalMinutes: stats.rows[0].total_minutes,
      isFirstBooking: stats.rows[0].total_bookings === 0,
    },
  });
};

const updateProfile = async (req, res) => {
  const { fullName, phone, playerRole } = req.body;

  if (phone && phone !== req.user.phone) {
    const taken = await query('SELECT 1 FROM users WHERE phone = $1 AND id <> $2', [phone, req.user.id]);
    if (taken.rowCount) {
      throw new ApiError(409, 'This mobile number is already registered', [
        { field: 'phone', message: 'This mobile number is already registered' },
      ]);
    }
  }

  const { rows } = await query(
    `UPDATE users SET
       full_name = COALESCE($1, full_name),
       phone = COALESCE($2, phone),
       player_role = COALESCE($3, player_role),
       updated_at = NOW()
     WHERE id = $4
     RETURNING id, full_name, email, phone, player_role, created_at`,
    [fullName || null, phone || null, playerRole || null, req.user.id]
  );
  res.json({ success: true, message: 'Profile updated', user: toPublicUser(rows[0]) });
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
    throw new ApiError(400, 'Current password is incorrect', [
      { field: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }
  const hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [hash, req.user.id]);
  res.json({ success: true, message: 'Password changed successfully' });
};

module.exports = { register, login, me, updateProfile, changePassword };
