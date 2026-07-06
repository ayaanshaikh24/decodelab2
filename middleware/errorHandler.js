/**
 * Centralized Express Error Handling Middleware.
 * Captures all unhandled runtime errors, prevents server crashes,
 * and standardizes response payloads without leaking internal stack traces.
 */
export function errorHandler(err, req, res, next) {
  // 1. Handle JSON parsing errors (e.g. malformed body payloads)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: "Bad Request",
      message: "The request body contains invalid, malformed JSON syntax."
    });
  }

  // 2. Log full error locally on the server for debugging
  console.error("Centralized Error Handler Caught Error:", err);

  // 3. Respond with safe, non-leaky 500 error to the client
  res.status(500).json({
    error: "Internal Server Error",
    message: "An unexpected error occurred on the server. Our engineering team has been notified."
  });
}
