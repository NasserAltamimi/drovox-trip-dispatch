// Every error in the API ends here, so all errors have the same shape: { "error": "message" }
const SERVER_ERROR = 500; // used when the error has no status code, which means a bug on our side

// Express knows this is an error handler because it has exactly 4 parameters, so keep "next".
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || SERVER_ERROR;

  // A bug: log it for us, but do not show its details to the user.
  if (statusCode === SERVER_ERROR) {
    console.error(err);
    return res.status(statusCode).json({ error: 'Something went wrong on the server' });
  }

  res.status(statusCode).json({ error: err.message });
};

module.exports = errorHandler;
