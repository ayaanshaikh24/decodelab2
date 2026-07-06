import server from "../server.js";

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

// Test API Keys
const USER_KEY = "user-key-123";
const ADMIN_KEY = "admin-key-999";

// Helper function to color code console output
function logPass(message) {
  console.log(`\x1b[32m[PASS] ${message}\x1b[0m`);
}

function logFail(message, details = "") {
  console.error(`\x1b[31m[FAIL] ${message}\x1b[0m`, details);
}

function logHeader(title) {
  console.log(`\n\x1b[36m=== ${title} ===\x1b[0m`);
}

// Custom assertion helper
async function assertResponse(testName, url, options, expectedStatus, validateFn) {
  try {
    const res = await fetch(url, options);
    if (res.status !== expectedStatus) {
      logFail(testName, `Expected status ${expectedStatus}, but got ${res.status}`);
      return { success: false, res };
    }

    let body = null;
    if (res.status !== 204) {
      body = await res.json();
    }

    if (validateFn) {
      const validationError = validateFn(body, res);
      if (validationError) {
        logFail(testName, `Validation failed: ${validationError}`);
        return { success: false, res, body };
      }
    }

    logPass(`${testName} (Status: ${res.status})`);
    return { success: true, res, body };
  } catch (err) {
    logFail(testName, `Request failed with error: ${err.message}`);
    return { success: false, error: err };
  }
}

async function runTests() {
  logHeader("Starting API Automated Test Suite");

  let createdProjectId = null;

  // 1. Check health / welcome endpoint
  await assertResponse(
    "GET Welcome Route",
    `${BASE_URL}/`,
    { method: "GET" },
    200,
    (body) => {
      if (!body.message || !body.version) return "Missing welcome message or version";
    }
  );

  // 2. GET /projects (Default mock data check)
  await assertResponse(
    "GET /projects (Fetch defaults)",
    `${BASE_URL}/projects`,
    { method: "GET" },
    200,
    (body) => {
      if (!Array.isArray(body) || body.length !== 3) {
        return `Expected 3 default projects, but got ${body.length}`;
      }
    }
  );

  // 3. POST /projects - Authenticated check (No API Key)
  await assertResponse(
    "POST /projects (No Auth Key - 401)",
    `${BASE_URL}/projects`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Fail Project", budget: 100 })
    },
    401,
    (body) => {
      if (body.error !== "Unauthorized") return "Expected error type 'Unauthorized'";
    }
  );

  // 4. POST /projects - Authenticated check (Invalid API Key)
  await assertResponse(
    "POST /projects (Invalid Auth Key - 401)",
    `${BASE_URL}/projects`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": "fake-key" },
      body: JSON.stringify({ name: "Fail Project", budget: 100 })
    },
    401,
    (body) => {
      if (body.error !== "Unauthorized") return "Expected error type 'Unauthorized'";
    }
  );

  // 5. POST /projects - Content-Type validation
  await assertResponse(
    "POST /projects (Wrong Content-Type - 400)",
    `${BASE_URL}/projects`,
    {
      method: "POST",
      headers: { "X-API-Key": USER_KEY, "Content-Type": "text/plain" },
      body: "plain text"
    },
    400,
    (body) => {
      if (!body.message.includes("Content-Type header must be set to 'application/json'")) {
        return `Unexpected error message: ${body.message}`;
      }
    }
  );

  // 6. POST /projects - Syntactic validation (Missing fields)
  await assertResponse(
    "POST /projects (Syntactic Validation - Missing fields - 400)",
    `${BASE_URL}/projects`,
    {
      method: "POST",
      headers: { "X-API-Key": USER_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ description: "No name or budget" })
    },
    400,
    (body) => {
      if (body.message !== "Syntactic validation failed." || body.errors.length !== 2) {
        return `Expected 2 syntactic issues, got ${JSON.stringify(body.errors)}`;
      }
    }
  );

  // 7. POST /projects - Semantic validation (Negative budget & bad email format)
  await assertResponse(
    "POST /projects (Semantic Validation - Negative budget & invalid email - 400)",
    `${BASE_URL}/projects`,
    {
      method: "POST",
      headers: { "X-API-Key": USER_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Semantic Project",
        budget: -500,
        contactEmail: "bad-email-format"
      })
    },
    400,
    (body) => {
      if (body.message !== "Semantic validation failed." || body.errors.length !== 2) {
        return `Expected 2 semantic errors, got ${JSON.stringify(body.errors)}`;
      }
    }
  );

  // 8. POST /projects - Valid Request (201 Created)
  const createProjResult = await assertResponse(
    "POST /projects (Valid Payload - 201)",
    `${BASE_URL}/projects`,
    {
      method: "POST",
      headers: { "X-API-Key": USER_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Cloud Migration Phase 1",
        description: "Migrate database structures to AWS Aurora.",
        budget: 45000,
        status: "active",
        contactEmail: "admin@decodelabs.com"
      })
    },
    201,
    (body) => {
      if (!body.id || body.name !== "Cloud Migration Phase 1") {
        return `Response does not contain valid project structure: ${JSON.stringify(body)}`;
      }
      createdProjectId = body.id;
    }
  );

  // 9. GET /projects/:id (Fetch created project)
  if (createdProjectId) {
    await assertResponse(
      `GET /projects/${createdProjectId} (Fetch created resource - 200)`,
      `${BASE_URL}/projects/${createdProjectId}`,
      { method: "GET" },
      200,
      (body) => {
        if (body.id !== createdProjectId) return `Expected ID ${createdProjectId}, got ${body.id}`;
      }
    );
  }

  // 10. GET /projects/non-existent-id (404 Not Found check)
  await assertResponse(
    "GET /projects/proj-999 (Fetch non-existent - 404)",
    `${BASE_URL}/projects/proj-999`,
    { method: "GET" },
    404,
    (body) => {
      if (body.error !== "Not Found" || !body.message.includes("proj-999")) {
        return `Unexpected response body: ${JSON.stringify(body)}`;
      }
    }
  );

  // 11. PUT /projects/:id (Update Project)
  if (createdProjectId) {
    await assertResponse(
      `PUT /projects/${createdProjectId} (Update Project - 200)`,
      `${BASE_URL}/projects/${createdProjectId}`,
      {
        method: "PUT",
        headers: { "X-API-Key": USER_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Cloud Migration Phase 1 (Updated)",
          description: "Updated migration scope.",
          budget: 52000,
          status: "on-hold",
          contactEmail: "manager@decodelabs.com"
        })
      },
      200,
      (body) => {
        if (body.budget !== 52000 || body.name !== "Cloud Migration Phase 1 (Updated)" || body.status !== "on-hold") {
          return `Project updates were not saved correctly: ${JSON.stringify(body)}`;
        }
      }
    );
  }

  // 12. DELETE /projects/:id - Authorization level check (User key trying to delete - 403)
  if (createdProjectId) {
    await assertResponse(
      `DELETE /projects/${createdProjectId} (User Key - 403 Forbidden)`,
      `${BASE_URL}/projects/${createdProjectId}`,
      {
        method: "DELETE",
        headers: { "X-API-Key": USER_KEY }
      },
      403,
      (body) => {
        if (body.error !== "Forbidden") return "Expected error type 'Forbidden'";
      }
    );
  }

  // 13. DELETE /projects/:id - Admin level check (Admin key deleting - 204)
  if (createdProjectId) {
    await assertResponse(
      `DELETE /projects/${createdProjectId} (Admin Key - 204 No Content)`,
      `${BASE_URL}/projects/${createdProjectId}`,
      {
        method: "DELETE",
        headers: { "X-API-Key": ADMIN_KEY }
      },
      204
    );

    // Verify it is deleted (404)
    await assertResponse(
      `GET /projects/${createdProjectId} (Verify deleted - 404)`,
      `${BASE_URL}/projects/${createdProjectId}`,
      { method: "GET" },
      404
    );
  }

  // 14. POST /projects/:id/tasks (Nested route - add task to non-existent project - 404)
  await assertResponse(
    "POST /projects/proj-999/tasks (Add task to non-existent project - 404)",
    `${BASE_URL}/projects/proj-999/tasks`,
    {
      method: "POST",
      headers: { "X-API-Key": USER_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Task 1", priority: "medium" })
    },
    404
  );

  // 15. POST /projects/proj-1/tasks (Nested route - add task to existing project - 201)
  await assertResponse(
    "POST /projects/proj-1/tasks (Add task to existing project - 201)",
    `${BASE_URL}/projects/proj-1/tasks`,
    {
      method: "POST",
      headers: { "X-API-Key": USER_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Integrate mock rate limiter",
        completed: false,
        priority: "high",
        dueDate: "2026-07-15T00:00:00.000Z"
      })
    },
    201,
    (body) => {
      if (body.projectId !== "proj-1" || body.title !== "Integrate mock rate limiter") {
        return `Task details incorrect: ${JSON.stringify(body)}`;
      }
    }
  );

  // 16. POST /projects/proj-1/tasks (Nested route - invalid priority/date syntax - 400)
  await assertResponse(
    "POST /projects/proj-1/tasks (Semantic validation failure on Task - 400)",
    `${BASE_URL}/projects/proj-1/tasks`,
    {
      method: "POST",
      headers: { "X-API-Key": USER_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Invalid task details",
        priority: "super-high", // invalid priority
        dueDate: "bad-date-format" // invalid date
      })
    },
    400,
    (body) => {
      if (body.message !== "Semantic validation failed." || body.errors.length !== 2) {
        return `Expected 2 errors, but got: ${JSON.stringify(body.errors)}`;
      }
    }
  );

  // 17. GET /projects/proj-1/tasks (Nested route - fetch project tasks - 200)
  await assertResponse(
    "GET /projects/proj-1/tasks (Fetch tasks - 200)",
    `${BASE_URL}/projects/proj-1/tasks`,
    { method: "GET" },
    200,
    (body) => {
      if (!Array.isArray(body) || body.length < 2) {
        return `Expected at least 2 tasks in proj-1, got ${body.length}`;
      }
    }
  );

  // 18. Rate limiting check (429 Too Many Requests)
  // Let's send a batch of requests in quick succession to hit the limit of 15 requests per minute
  logHeader("Testing Rate Limiter (Simulating 429)...");
  let triggered429 = false;
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${BASE_URL}/projects`);
    if (res.status === 429) {
      triggered429 = true;
      logPass(`Successfully hit Rate Limit on request #${i + 1} (Status: 429)`);
      const body = await res.json();
      console.log(`429 Body:`, JSON.stringify(body));
      break;
    }
  }

  if (!triggered429) {
    logFail("Rate limiter did not trigger. Ensure MAX_REQUESTS is low enough to hit in rapid succession.");
  }

  logHeader("All Tests Completed.");

  // Gracefully close server
  server.close(() => {
    console.log("Server shut down successfully.");
    process.exit(0);
  });
}

runTests();
