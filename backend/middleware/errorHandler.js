/**
 * Global Express error handler. Must be registered last.
 * Maps Mongoose and JWT errors cleanly without exposing raw errors or stack traces.
 */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(', ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'} format.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = err.keyPattern ? Object.keys(err.keyPattern)[0] : null;
    if (duplicateField === 'email') {
      message = 'An account with this email already exists.';
    } else if (duplicateField === 'appointmentNo') {
      message = 'Duplicate appointment number conflict. Please retry.';
    } else {
      message = 'Duplicate record conflict.';
    }
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token.';
  } else if (statusCode === 500 && !err.statusCode) {
    message = 'Internal server error';
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = errorHandler;
