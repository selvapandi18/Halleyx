const { validationResult } = require('express-validator');

function validateRequest(req, res, next) {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    return res.status(400).json({
      errors: result.array().map((err) => ({
        field:   err.param || err.path || 'unknown',
        message: err.msg
      }))
    });
  }

  next();
}

module.exports = validateRequest;