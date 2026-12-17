/**
 * Operational HTTP error whose message is safe to expose to API clients (4xx).
 */
class AppError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   */
  constructor(statusCode, message) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = {
  AppError,
};
