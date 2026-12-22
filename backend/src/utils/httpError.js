// An error that carries its HTTP status code. errorHandler.js turns it into the response.
const httpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

module.exports = httpError;
