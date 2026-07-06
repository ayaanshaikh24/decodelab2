// In-memory data store mimicking a database.
// Resets when the server restarts.

export const db = {
  projects: [
    {
      id: "proj-1",
      name: "E-Commerce Frontend Redesign",
      description: "Migrate the legacy JSP frontend to a modern React SPA with clean CSS Grid layouts.",
      budget: 15000,
      status: "active",
      createdAt: "2026-06-01T10:00:00.000Z"
    },
    {
      id: "proj-2",
      name: "API Gateway Optimization",
      description: "Improve request routing throughput and add centralized rate-limiting.",
      budget: 8500,
      status: "completed",
      createdAt: "2026-06-15T14:30:00.000Z"
    },
    {
      id: "proj-3",
      name: "Mobile App Beta Testing",
      description: "Organize user feedback sessions and track crashes for the iOS/Android release candidate.",
      budget: 4200,
      status: "on-hold",
      createdAt: "2026-07-01T09:15:00.000Z"
    }
  ],
  tasks: [
    {
      id: "task-1",
      projectId: "proj-1",
      title: "Set up project boilerplate with Vite",
      completed: true,
      priority: "high",
      dueDate: "2026-06-05T17:00:00.000Z"
    },
    {
      id: "task-2",
      projectId: "proj-1",
      title: "Create accessible checkout form component",
      completed: false,
      priority: "high",
      dueDate: "2026-07-20T17:00:00.000Z"
    },
    {
      id: "task-3",
      projectId: "proj-2",
      title: "Benchmark current response latency",
      completed: true,
      priority: "medium",
      dueDate: "2026-06-20T12:00:00.000Z"
    },
    {
      id: "task-4",
      projectId: "proj-3",
      title: "Recruit 50 external beta testers",
      completed: false,
      priority: "low",
      dueDate: "2026-08-01T18:00:00.000Z"
    }
  ],
  apiKeys: {
    "user-key-123": { userId: "user-1", name: "Ayaan User", role: "user" },
    "admin-key-999": { userId: "admin-1", name: "System Admin", role: "admin" }
  }
};

// --- Project Helper Functions ---

export function getProjects(filters = {}) {
  let result = [...db.projects];
  if (filters.status) {
    result = result.filter(p => p.status === filters.status);
  }
  return result;
}

export function getProjectById(id) {
  return db.projects.find(p => p.id === id);
}

export function createProject(data) {
  const newProject = {
    id: `proj-${Date.now()}`,
    name: data.name.trim(),
    description: data.description ? data.description.trim() : "",
    budget: Number(data.budget),
    status: data.status || "active",
    createdAt: new Date().toISOString()
  };
  db.projects.push(newProject);
  return newProject;
}

export function updateProject(id, data) {
  const index = db.projects.findIndex(p => p.id === id);
  if (index === -1) return null;

  db.projects[index] = {
    ...db.projects[index],
    name: data.name.trim(),
    description: data.description ? data.description.trim() : "",
    budget: Number(data.budget),
    status: data.status
  };
  return db.projects[index];
}

export function deleteProject(id) {
  const index = db.projects.findIndex(p => p.id === id);
  if (index === -1) return false;

  // Remove project
  db.projects.splice(index, 1);
  // Cascading delete: Remove associated tasks
  db.tasks = db.tasks.filter(t => t.projectId !== id);
  return true;
}

// --- Task Helper Functions ---

export function getTasksForProject(projectId) {
  return db.tasks.filter(t => t.projectId === projectId);
}

export function createTask(projectId, data) {
  const newTask = {
    id: `task-${Date.now()}`,
    projectId: projectId,
    title: data.title.trim(),
    completed: data.completed !== undefined ? Boolean(data.completed) : false,
    priority: data.priority || "medium",
    dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // default 7 days from now
  };
  db.tasks.push(newTask);
  return newTask;
}
