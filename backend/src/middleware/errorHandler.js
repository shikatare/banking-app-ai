const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal Server Error";
  
    // Mongoose validation error
    if (err.name === "ValidationError") {
      statusCode = 400;
      message = Object.values(err.errors).map((e) => e.message).join(", ");
    }
  
    // Mongoose duplicate key
    if (err.code === 11000) {
      statusCode = 409;
      const field = Object.keys(err.keyValue)[0];
      message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    }
  
    // JWT errors
    if (err.name === "JsonWebTokenError") {
      statusCode = 401;
      message = "Invalid token";
    }
    if (err.name === "TokenExpiredError") {
      statusCode = 401;
      message = "Token expired";
    }
  
    // Multer errors
    if (err.code === "LIMIT_FILE_SIZE") {
      statusCode = 400;
      message = `File too large. Max size: ${process.env.MAX_FILE_SIZE_MB || 10}MB`;
    }
  
    if (process.env.NODE_ENV === "development") {
      console.error(`[ERROR] ${statusCode}: ${message}`, err.stack);
    }
  
    res.status(statusCode).json({
      success: false,
      message,
      ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
  };
  
  module.exports = errorHandler;