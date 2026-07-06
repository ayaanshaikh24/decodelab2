import express from "express";
import projectRoutes from "./routes/projectRoutes.js";
import { rateLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 3000;

// --- Global Middleware ---

// 1. Enforce Rate Limiting (Simulates 429 Too Many Requests)
app.use(rateLimiter);

// 2. Strict Content-Type Gatekeeper for Write Operations (POST/PUT)
// Ensures body payload contains JSON structured data, rejecting XML, raw text, etc.
app.use((req, res, next) => {
  if (["POST", "PUT"].includes(req.method)) {
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.includes("application/json")) {
      return res.status(400).json({
        error: "Bad Request",
        message: "Content-Type header must be set to 'application/json' for all write operations."
      });
    }
  }
  next();
});

// 3. Built-in JSON parser (with error bubbling for invalid syntax)
app.use(express.json());

// --- Mount Routes ---
app.use("/", projectRoutes);

// --- Health Check / Welcome Route ---
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to the Project & Task Management API",
    version: "1.0.0",
    docs: "/README.md"
  });
});

// --- Catch-All for Unmatched Routes (RESTful 404) ---
app.use((req, res, next) => {
  res.status(404).json({
    error: "Not Found",
    message: `The endpoint '${req.method} ${req.path}' does not exist on this server.`
  });
});

// --- Centralized Error Handling Middleware (Must be the last middleware) ---
app.use(errorHandler);

// Start the server
const server = app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

export default server;
