import { getProjectById } from "../data/mockStore.js";

/**
 * Helper to check if a value is a valid email format (semantic check).
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Middleware to validate Project request body (Syntactic + Semantic).
 * Used for POST (creation) and PUT (replacement).
 */
export function validateProject(req, res, next) {
  const errors = [];
  const body = req.body;

  // --- LAYER 1: Syntactic Validation (Shape & Types) ---

  // Check if body is empty
  if (!body || Object.keys(body).length === 0) {
    return res.status(400).json({
      error: "Bad Request",
      message: "Request body is empty or not valid JSON."
    });
  }

  // 1. name validation
  if (body.name === undefined) {
    errors.push({ field: "name", issue: "name is required" });
  } else if (typeof body.name !== "string") {
    errors.push({ field: "name", issue: "name must be a string" });
  }

  // 2. budget validation
  if (body.budget === undefined) {
    errors.push({ field: "budget", issue: "budget is required" });
  } else if (typeof body.budget !== "number" && isNaN(Number(body.budget))) {
    errors.push({ field: "budget", issue: "budget must be a number" });
  }

  // 3. description validation (optional)
  if (body.description !== undefined && typeof body.description !== "string") {
    errors.push({ field: "description", issue: "description must be a string" });
  }

  // 4. status validation (optional)
  if (body.status !== undefined && typeof body.status !== "string") {
    errors.push({ field: "status", issue: "status must be a string" });
  }

  // 5. contactEmail validation (optional)
  if (body.contactEmail !== undefined && typeof body.contactEmail !== "string") {
    errors.push({ field: "contactEmail", issue: "contactEmail must be a string" });
  }

  // Return early if basic syntax checks fail
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Bad Request",
      message: "Syntactic validation failed.",
      errors
    });
  }

  // --- LAYER 2: Semantic Validation (Logical constraints) ---

  // 1. name trim check
  if (body.name.trim().length === 0) {
    errors.push({ field: "name", issue: "name cannot be empty or only whitespace" });
  }

  // 2. budget range check
  const budgetNum = Number(body.budget);
  if (budgetNum < 0) {
    errors.push({ field: "budget", issue: "budget must be a non-negative number" });
  }

  // 3. status enum check
  const allowedStatuses = ["active", "completed", "on-hold"];
  if (body.status !== undefined && !allowedStatuses.includes(body.status.trim())) {
    errors.push({
      field: "status",
      issue: `status must be one of: ${allowedStatuses.join(", ")}`
    });
  }

  // 4. contactEmail format check
  if (body.contactEmail !== undefined && body.contactEmail.trim().length > 0) {
    if (!EMAIL_REGEX.test(body.contactEmail.trim())) {
      errors.push({ field: "contactEmail", issue: "contactEmail must be a valid email format (e.g., user@example.com)" });
    }
  }

  // Respond with 400 Bad Request if semantic validation fails
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Bad Request",
      message: "Semantic validation failed.",
      errors
    });
  }

  // All checks passed
  next();
}

/**
 * Middleware to validate Task request body (Syntactic + Semantic).
 * Used for POST /projects/:id/tasks.
 */
export function validateTask(req, res, next) {
  const errors = [];
  const body = req.body;

  // --- LAYER 1: Syntactic Validation (Shape & Types) ---

  if (!body || Object.keys(body).length === 0) {
    return res.status(400).json({
      error: "Bad Request",
      message: "Request body is empty or not valid JSON."
    });
  }

  // 1. title validation
  if (body.title === undefined) {
    errors.push({ field: "title", issue: "title is required" });
  } else if (typeof body.title !== "string") {
    errors.push({ field: "title", issue: "title must be a string" });
  }

  // 2. completed validation (optional)
  if (body.completed !== undefined && typeof body.completed !== "boolean") {
    errors.push({ field: "completed", issue: "completed must be a boolean" });
  }

  // 3. priority validation (optional)
  if (body.priority !== undefined && typeof body.priority !== "string") {
    errors.push({ field: "priority", issue: "priority must be a string" });
  }

  // 4. dueDate validation (optional)
  if (body.dueDate !== undefined && typeof body.dueDate !== "string") {
    errors.push({ field: "dueDate", issue: "dueDate must be a ISO date string" });
  }

  // Return early if basic syntax checks fail
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Bad Request",
      message: "Syntactic validation failed.",
      errors
    });
  }

  // --- LAYER 2: Semantic Validation (Logical constraints) ---

  // 1. title trim check
  if (body.title.trim().length === 0) {
    errors.push({ field: "title", issue: "title cannot be empty or only whitespace" });
  }

  // 2. priority enum check
  const allowedPriorities = ["low", "medium", "high"];
  if (body.priority !== undefined && !allowedPriorities.includes(body.priority.trim().toLowerCase())) {
    errors.push({
      field: "priority",
      issue: `priority must be one of: ${allowedPriorities.join(", ")}`
    });
  }

  // 3. dueDate format check
  if (body.dueDate !== undefined) {
    const parsedDate = Date.parse(body.dueDate);
    if (isNaN(parsedDate)) {
      errors.push({ field: "dueDate", issue: "dueDate must be a valid date format" });
    }
  }

  // Respond with 400 Bad Request if semantic validation fails
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Bad Request",
      message: "Semantic validation failed.",
      errors
    });
  }

  // All checks passed
  next();
}

/**
 * Middleware to verify resource existence (Semantic check of referenced URL identifier).
 * If the project does not exist, terminates with a 404 Not Found.
 */
export function validateProjectExists(req, res, next) {
  const projectId = req.params.id || req.params.projectId;
  const project = getProjectById(projectId);

  if (!project) {
    return res.status(404).json({
      error: "Not Found",
      message: `Project with ID '${projectId}' was not found.`
    });
  }

  // Cache found project to avoid fetching again in controllers
  req.project = project;
  next();
}
