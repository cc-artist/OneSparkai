const path = require('path');
const fs = require('fs');
const winston = require('winston');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({
    stack: true
  }),
  winston.format.splat(),
  winston.format.json()
);

// Get log level from environment or use default
const logLevel = process.env.LOG_LEVEL || 'debug';

// Serverless platforms (Vercel / AWS Lambda) expose a read-only filesystem,
// so file transports must be skipped there.
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

const transports = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  })
];

if (!isServerless) {
  // Create logs directory before attaching file transports
  const logsDir = path.join(__dirname, '../logs');
  try {
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }

    transports.push(
      // Write all logs with level 'error' and below to error.log
      new winston.transports.File({
        filename: path.join(logsDir, 'error.log'),
        level: 'error',
        maxsize: 5242880, // 5MB
        maxFiles: 5
      }),
      // Write all logs with level 'info' and below to combined.log
      new winston.transports.File({
        filename: path.join(logsDir, 'combined.log'),
        maxsize: 5242880, // 5MB
        maxFiles: 5
      })
    );
  } catch (error) {
    // Fall back to console only when the log directory cannot be created
    console.warn('Unable to initialize file logging, using console only:', error.message);
  }
}

// Create logger
const logger = winston.createLogger({
  level: logLevel,
  format: logFormat,
  defaultMeta: {
    service: 'one-spark-backend'
  },
  transports
});

module.exports = logger;
