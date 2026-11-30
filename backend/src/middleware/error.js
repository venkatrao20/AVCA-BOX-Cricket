const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body must be valid JSON' });
  }

  // Postgres unique violation (race between check and insert)
  if (err.code === '23505') {
    const field = /phone/.test(err.detail || err.constraint || '') ? 'phone' : 'email';
    const message =
      field === 'phone' ? 'This mobile number is already registered' : 'This email is already registered';
    return res.status(409).json({ success: false, message, errors: [{ field, message }] });
  }

  const status = err instanceof ApiError ? err.status : 500;
  if (status >= 500) console.error('[error]', err);

  return res.status(status).json({
    success: false,
    message: status >= 500 ? 'Something went wrong, please try again' : err.message,
    ...(err.errors ? { errors: err.errors } : {}),
  });
};

module.exports = { notFound, errorHandler };
