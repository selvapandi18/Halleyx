function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const ts = new Date().toISOString();
  console.error(`[${ts}] ERROR ${req.method} ${req.originalUrl}: ${err.message}`);
  return res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
}

module.exports = errorHandler;