export function errorHandler(err, _req, res, _next) {
  // Explicit simulation or custom domain errors
  if (err.name === 'SimulationError') {
    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message,
    });
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid identifier format for field "${err.path}".`,
    });
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join(' ') || 'Validation failed.',
    });
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    if (err.keyPattern?.nameLower || err.keyPattern?.name) {
      return res.status(409).json({
        success: false,
        message: 'A service with this name already exists.',
      });
    }
    if (err.keyPattern?.sourceServiceId || err.keyPattern?.targetServiceId) {
      return res.status(409).json({
        success: false,
        message: 'This dependency relationship already exists.',
      });
    }
    return res.status(409).json({
      success: false,
      message: 'A duplicate record already exists.',
    });
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request body exceeds the allowed size.',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  if (statusCode >= 500) {
    console.error('Unhandled server error:', err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'An unexpected server error occurred.' : err.message,
  });
}
