// In-memory sliding window rate limiter.
// Map of IP -> array of timestamps (numbers)
const requestLogs = {};

// Configurations
const WINDOW_MS = 60 * 1000; // 1 minute window
const MAX_REQUESTS = 25; // Max 25 requests per minute

export function rateLimiter(req, res, next) {
  const ip = req.ip || req.headers["x-forwarded-for"] || "unknown-ip";
  const now = Date.now();

  // Initialize or fetch client requests log
  if (!requestLogs[ip]) {
    requestLogs[ip] = [];
  }

  // Filter out requests that are older than the time window
  requestLogs[ip] = requestLogs[ip].filter(timestamp => now - timestamp < WINDOW_MS);

  const requestCount = requestLogs[ip].length;

  // Set rate limiting headers
  res.setHeader("X-RateLimit-Limit", MAX_REQUESTS);
  res.setHeader("X-RateLimit-Remaining", Math.max(0, MAX_REQUESTS - requestCount));
  res.setHeader("X-RateLimit-Reset", new Date(now + WINDOW_MS).toISOString());

  // Check limit
  if (requestCount >= MAX_REQUESTS) {
    return res.status(429).json({
      error: "Too Many Requests",
      message: `Rate limit exceeded. Maximum allowed requests is ${MAX_REQUESTS} per minute. Please try again later.`,
      retryAfter: "60 seconds"
    });
  }

  // Log current request timestamp
  requestLogs[ip].push(now);
  next();
}
