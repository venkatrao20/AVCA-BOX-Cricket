class ApiError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} message human readable message
   * @param {Array<{field: string, message: string}>} [errors] field level errors
   */
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

module.exports = ApiError;
