const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../db/pool');
const ApiError = require('../utils/ApiError');

const signToken = (user) =>
  jwt.sign({ sub: String(user.id), email: user.email }, config.jwtSecret, {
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
    'SELECT id, full_name, email, phone, player_role, created_at FROM users WHERE id = $1',
    [Number(payload.sub)]
  );
  if (!rows[0]) return next(new ApiError(401, 'Account no longer exists'));

  req.user = rows[0];
  return next();
};

module.exports = { signToken, requireAuth };
