const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../db/pool');
const ApiError = require('../utils/ApiError');

const signToken = (user) =>
  jwt.sign({ sub: String(user.id), email: user.email, sv: user.session_version || 0 }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

/** Requires "Authorization: Bearer <token>" and attaches req.user */
const requireAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'Please log in to continue'));
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Invalid token';
    return next(new ApiError(401, message));
  }

  const { rows } = await query(
    'SELECT id, full_name, email, phone, role, player_role, avatar_url, session_version, created_at FROM users WHERE id = $1',
    [Number(payload.sub)]
  );
  if (!rows[0]) return next(new ApiError(401, 'Account no longer exists'));
  if (payload.sv !== rows[0].session_version) return next(new ApiError(401, 'Session expired, please log in again'));

  req.user = rows[0];
  return next();
};

const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return requireAuth(req, res, next);
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') return next(new ApiError(403, 'Administrator access required'));
  return next();
};

module.exports = { signToken, requireAuth, optionalAuth, requireAdmin };
