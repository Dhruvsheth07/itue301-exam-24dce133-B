const jwt = require('jsonwebtoken');

/**
 * Verifies the Bearer JWT from the Authorization header and attaches req.user = { id, role }.
 */
function authGuard(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Missing Bearer token.',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Empty Bearer token.',
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const configError = new Error('JWT_SECRET is not configured');
    configError.statusCode = 500;
    return next(configError);
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = {
      id: decoded.id,
      role: decoded.role,
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message:
        err.name === 'TokenExpiredError'
          ? 'Session expired. Please log in again.'
          : 'Invalid authentication token.',
    });
  }
}

module.exports = authGuard;
