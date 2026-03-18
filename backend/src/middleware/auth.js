const jwt            = require('jsonwebtoken');
const { User }       = require('../models');
const { JWT_SECRET } = require('../config/config');

// ── authenticate ──────────────────────────────────────────────────────────────
async function authenticate(req, res, next) {
  try {
    const header = req.headers['authorization'];
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided.' });
    }

    const token = header.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized: Token missing.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
    }

    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] }
    });

    if (!user)           return res.status(401).json({ error: 'Unauthorized: User not found.' });
    if (!user.is_active) return res.status(401).json({ error: 'Unauthorized: Account deactivated.' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: `Unauthorized: ${err.message}` });
  }
}

// ── authorize ─────────────────────────────────────────────────────────────────
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Not authenticated.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${roles.join(' or ')}.`
      });
    }
    next();
  };
}

module.exports = { authenticate, authorize };