import express from "express";
import {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getTasksForProject,
  createTask
} from "../data/mockStore.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import {
  validateProject,
  validateTask,
  validateProjectExists
} from "../middleware/validation.js";

const router = express.Router();

/**
 * Controller helper to automatically catch errors and forward them to Express's next() handler,
 * avoiding boilerplate try-catch blocks in each route.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ==========================================
// Projects Resource Endpoints (CRUD)
// ==========================================

// 1. GET /projects - Get list of projects (with optional status filtering)
router.get(
  "/projects",
  authenticate,
  asyncHandler(async (req, res) => {
    const filters = {};
    if (req.query.status) {
      filters.status = req.query.status.toString();
    }
    const projects = getProjects(filters);
    res.status(200).json(projects);
  })
);

// 2. GET /projects/:id - Get project by ID
router.get(
  "/projects/:id",
  authenticate,
  validateProjectExists,
  asyncHandler(async (req, res) => {
    // Project is pre-fetched and cached on req.project by validateProjectExists
    res.status(200).json(req.project);
  })
);

// 3. POST /projects - Create a new project
router.post(
  "/projects",
  authenticate,
  validateProject,
  asyncHandler(async (req, res) => {
    const newProj = createProject(req.body);
    res.status(201).json(newProj);
  })
);

// 4. PUT /projects/:id - Replace/Update a project
router.put(
  "/projects/:id",
  authenticate,
  validateProjectExists,
  validateProject,
  asyncHandler(async (req, res) => {
    const updatedProj = updateProject(req.params.id, req.body);
    res.status(200).json(updatedProj);
  })
);

// 5. DELETE /projects/:id - Delete a project (restricted to Admins)
router.delete(
  "/projects/:id",
  authenticate,
  requireAdmin,
  validateProjectExists,
  asyncHandler(async (req, res) => {
    deleteProject(req.params.id);
    // 204 No Content responds with empty body
    res.status(204).send();
  })
);

// ==========================================
// Tasks Nested Resource Endpoints
// ==========================================

// 6. GET /projects/:id/tasks - Get tasks of a specific project
router.get(
  "/projects/:id/tasks",
  authenticate,
  validateProjectExists,
  asyncHandler(async (req, res) => {
    const tasks = getTasksForProject(req.params.id);
    res.status(200).json(tasks);
  })
);

// 7. POST /projects/:id/tasks - Create a task under a specific project
router.post(
  "/projects/:id/tasks",
  authenticate,
  validateProjectExists,
  validateTask,
  asyncHandler(async (req, res) => {
    const newTask = createTask(req.params.id, req.body);
    res.status(201).json(newTask);
  })
);

export default router;
