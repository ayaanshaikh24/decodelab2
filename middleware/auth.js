import { db } from "../data/mockStore.js";

/**
 * Authentication middleware to verify X-API-Key header.
 * Demonstrates stateless request handling by mapping header token to user identity.
 */
export function authenticate(req, res, next) {
  const apiKey = req.headers["x-api-key"];

  // GET requests are public (read-only), but we still attach user info if they provide a valid key
  if (req.method === "GET") {
    if (apiKey) {
      const user = db.apiKeys[apiKey];
      if (!user) {
        return res.status(401).json({
          error: "Unauthorized",
          message: "The provided X-API-Key is invalid."
        });
      }
      req.user = user;
    } else {
      req.user = { role: "guest" };
    }
    return next();
  }

  // POST, PUT, DELETE operations require authentication
  if (!apiKey) {
    return res.status(401).json({
      error: "Unauthorized",
      message: "Authentication required. Please provide a valid X-API-Key header."
    });
  }

  const user = db.apiKeys[apiKey];
  if (!user) {
    return res.status(401).json({
      error: "Unauthorized",
      message: "The provided X-API-Key is invalid."
    });
  }

  // Attach user context to request
  req.user = user;
  next();
}

/**
 * Authorization middleware to check if user has admin privileges.
 * Demonstrates the 403 Forbidden scenario.
 */
export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      error: "Forbidden",
      message: "Access denied. Admin privileges are required to perform this action."
    });
  }
  next();
}
