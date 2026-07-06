# DecodeLabs Project & Task Manager API

Welcome to Project 2 of the Full Stack Development internship: **Simple Backend API to Handle Application Logic**.

This is a Node.js + Express RESTful API representing a project and task management system. The application serves as the integration/logic layer ("nervous system") of a full stack application and adheres to strict architectural standards (clean REST conventions, status codes, input validations, statelessness, and rate-limiting).

---

## 🛠️ Stack & Architecture Overview

- **Runtime & Framework**: Node.js & Express.js (ES Modules syntax).
- **Data Persistence**: In-memory database store (`data/mockStore.js`), resetting on server restarts.
- **Security & Authorization**: Header-based stateless authorization using a token header (`X-API-Key`).
- **Rate Limiting**: Built-in IP-based sliding window rate limiter allowing max 25 requests per minute per IP.
- **Robustness**: Global content-type enforcement (strictly accepts `application/json` for writing) and a centralized error handling middleware to gracefully log errors and return standardized responses without leaking server stack traces.

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18.0.0 or higher recommended)
- npm (v9.0.0 or higher)

### Installation

1. Install package dependencies:
   ```bash
   npm install
   ```

2. Start the development server (runs nodemon):
   ```bash
   npm run dev
   ```
   Or start the production server:
   ```bash
   npm start
   ```

3. Run the automated test suite to check all endpoints:
   ```bash
   node scratch/test_api.js
   ```

---

## 🔑 Authentication Keys

We simulate authentication using the `X-API-Key` request header.

- **Guest (No Key)**: Read-only access (`GET` requests only).
- **User Key (`user-key-123`)**: Standard privileges (Can read, create projects, edit projects, and create tasks).
- **Admin Key (`admin-key-999`)**: Administrative privileges (Same as User plus authority to `DELETE` projects).

---

## 📝 API Endpoints & Executable Examples

The API URL is hosted locally at: `http://localhost:3000`

### 1. Welcome & Health Check
- **Endpoint**: `GET /`
- **Purpose**: Server health check and API version details.
- **Access**: Public (Guest)
- **Response**: `200 OK`
  ```json
  {
    "message": "Welcome to the Project & Task Management API",
    "version": "1.0.0",
    "docs": "/README.md"
  }
  ```
- **Executable Command**:
  ```bash
  curl -X GET http://localhost:3000/
  ```

---

### 2. Get All Projects
- **Endpoint**: `GET /projects`
- **Purpose**: Retrieve a list of all projects. Supports filtering by status using query parameters.
- **Query Parameter**: `status` (Optional. Values: `active`, `completed`, `on-hold`)
- **Access**: Public (Guest)
- **Response**: `200 OK`
  ```json
  [
    {
      "id": "proj-1",
      "name": "E-Commerce Frontend Redesign",
      "description": "Migrate the legacy JSP frontend to a modern React SPA with clean CSS Grid layouts.",
      "budget": 15000,
      "status": "active",
      "createdAt": "2026-06-01T10:00:00.000Z"
    }
  ]
  ```
- **Executable Commands**:
  ```bash
  # Get all projects
  curl -X GET http://localhost:3000/projects

  # Get only active projects
  curl -X GET "http://localhost:3000/projects?status=active"
  ```

---

### 3. Get Project by ID
- **Endpoint**: `GET /projects/:id`
- **Purpose**: Retrieve details of a specific project by its identifier.
- **Access**: Public (Guest)
- **Responses**:
  - `200 OK` if the project exists.
  - `404 Not Found` if the project does not exist.
- **Executable Commands**:
  ```bash
  # Successful retrieval (id: proj-1)
  curl -X GET http://localhost:3000/projects/proj-1

  # Not Found error (id: proj-999)
  curl -X GET http://localhost:3000/projects/proj-999
  ```

---

### 4. Create Project
- **Endpoint**: `POST /projects`
- **Purpose**: Create a new project.
- **Access**: Authenticated (Requires User or Admin API Key).
- **Required Headers**:
  - `Content-Type: application/json`
  - `X-API-Key: user-key-123`
- **Request Body Schema**:
  - `name`: string (Required, non-empty)
  - `budget`: number (Required, >= 0)
  - `description`: string (Optional)
  - `status`: string (Optional, one of: `active`, `completed`, `on-hold`)
  - `contactEmail`: string (Optional, valid email format)
- **Responses**:
  - `201 Created` on successful creation.
  - `400 Bad Request` if syntax validation fails or logical/semantic constraints are broken.
  - `401 Unauthorized` if the `X-API-Key` is missing or invalid.
- **Executable Commands**:
  ```bash
  # Valid Request (Creates project)
  curl -X POST http://localhost:3000/projects \
    -H "Content-Type: application/json" \
    -H "X-API-Key: user-key-123" \
    -d '{"name": "Database Sharding Implementation", "description": "Partition SQL databases for performance", "budget": 24000, "status": "active", "contactEmail": "db-team@example.com"}'

  # Invalid Request - Negative Budget (400 Bad Request - Semantic Failure)
  curl -X POST http://localhost:3000/projects \
    -H "Content-Type: application/json" \
    -H "X-API-Key: user-key-123" \
    -d '{"name": "Broken Budget Project", "budget": -100}'

  # Invalid Request - Missing Authentication (401 Unauthorized)
  curl -X POST http://localhost:3000/projects \
    -H "Content-Type: application/json" \
    -d '{"name": "Unauthorized Project", "budget": 5000}'
  ```

---

### 5. Replace/Update Project
- **Endpoint**: `PUT /projects/:id`
- **Purpose**: Replace all attributes of an existing project.
- **Access**: Authenticated (Requires User or Admin API key).
- **Request Body Schema**: Same as `POST /projects`.
- **Responses**:
  - `200 OK` on successful update.
  - `400 Bad Request` if validation fails.
  - `401 Unauthorized` if keys are invalid.
  - `404 Not Found` if the project identifier in the URL doesn't exist.
- **Executable Commands**:
  ```bash
  # Valid Update of project proj-2
  curl -X PUT http://localhost:3000/projects/proj-2 \
    -H "Content-Type: application/json" \
    -H "X-API-Key: user-key-123" \
    -d '{"name": "API Gateway Optimization v2", "description": "Upgraded deployment to Express Gateway", "budget": 9500, "status": "active", "contactEmail": "infra@example.com"}'
  ```

---

### 6. Delete Project
- **Endpoint**: `DELETE /projects/:id`
- **Purpose**: Delete a project and its associated nested tasks.
- **Access**: Admin only (Requires Admin API Key `admin-key-999`).
- **Responses**:
  - `204 No Content` on successful deletion (empty body).
  - `401 Unauthorized` if API key is missing or invalid.
  - `403 Forbidden` if using a standard User API Key.
  - `404 Not Found` if project does not exist.
- **Executable Commands**:
  ```bash
  # Unauthorized attempt using standard User key (403 Forbidden)
  curl -X DELETE http://localhost:3000/projects/proj-3 \
    -H "X-API-Key: user-key-123"

  # Authorized deletion using Admin key (204 No Content)
  curl -X DELETE http://localhost:3000/projects/proj-3 \
    -H "X-API-Key: admin-key-999"
  ```

---

### 7. Get Project Tasks (Nested Route)
- **Endpoint**: `GET /projects/:id/tasks`
- **Purpose**: Retrieve all tasks nested under a specific project.
- **Access**: Public (Guest)
- **Responses**:
  - `200 OK` with list of tasks.
  - `404 Not Found` if the parent project does not exist.
- **Executable Commands**:
  ```bash
  # Retrieve tasks for project proj-1
  curl -X GET http://localhost:3000/projects/proj-1/tasks

  # Not Found error when parent project doesn't exist (404 Not Found)
  curl -X GET http://localhost:3000/projects/proj-999/tasks
  ```

---

### 8. Create Task Under Project (Nested Route)
- **Endpoint**: `POST /projects/:id/tasks`
- **Purpose**: Create a new task associated with the project specified by `:id`.
- **Access**: Authenticated (Requires User or Admin API Key).
- **Request Body Schema**:
  - `title`: string (Required, non-empty)
  - `completed`: boolean (Optional, default: `false`)
  - `priority`: string (Optional, one of: `low`, `medium`, `high`, default: `medium`)
  - `dueDate`: string (Optional, valid ISO date format)
- **Responses**:
  - `201 Created` with the new task payload.
  - `400 Bad Request` if title is empty or types/enums are invalid.
  - `404 Not Found` if the parent project does not exist.
- **Executable Commands**:
  ```bash
  # Add valid task to project proj-1
  curl -X POST http://localhost:3000/projects/proj-1/tasks \
    -H "Content-Type: application/json" \
    -H "X-API-Key: user-key-123" \
    -d '{"title": "Implement JWT Middleware", "priority": "high", "dueDate": "2026-07-25T12:00:00.000Z"}'

  # Failed creation - Invalid priority and date format (400 Bad Request)
  curl -X POST http://localhost:3000/projects/proj-1/tasks \
    -H "Content-Type: application/json" \
    -H "X-API-Key: user-key-123" \
    -d '{"title": "Broken Task", "priority": "urgent", "dueDate": "next-tuesday"}'
  ```

---

## 🏛️ Architectural Implementation Details

### 1. HTTP Status Code Vocabulary
We deliberately mapped specific statuses to represent API outcomes accurately:
* **`200 OK`**: Returned for successful data retrievals (`GET /projects`) and updates (`PUT /projects/:id`).
* **`201 Created`**: Returned upon resource creation (`POST /projects` and `POST /projects/:id/tasks`).
* **`204 No Content`**: Returned for successful deletions (`DELETE /projects/:id`) since no response body is necessary.
* **`400 Bad Request`**: Sent when validation fails (invalid JSON syntax, empty strings, missing fields, or negative budgets) or when request content headers are invalid.
* **`401 Unauthorized`**: Sent when writing to the API without an `X-API-Key` or with an invalid token.
* **`403 Forbidden`**: Returned when an authenticated client requests access to a route above their permission tier (e.g. standard User attempting `DELETE`).
* **`404 Not Found`**: Returned when the resource referenced by the URL identifier (projects or tasks) is missing.
* **`429 Too Many Requests`**: Dispatched by our custom rate limiter if a client surpasses 25 requests per minute.
* **`500 Internal Server Error`**: Caught by centralized error-handling middleware to prevent application crashes and avoid leaking sensitive backend details.

### 2. Syntactic vs Semantic Validation
The validation layer (`middleware/validation.js`) ensures maximum robustness before data reaches business logic:
* **Syntactic Checks**: Validates payload shape. Checks if the incoming data is JSON, checks for the presence of required fields (`name`, `budget`, `title`), and asserts that fields match correct primitives (`string` for name, `number` for budget, `boolean` for completed).
* **Semantic Checks**: Validates domain logic constraints. Checks if string fields are empty after trimming, asserts that `budget` is $\ge 0$, matches `status` and `priority` to valid enum keys, and enforces proper structure for email and date patterns. It also verifies that referenced resource IDs exist in-memory (e.g., project presence before task insertion).

### 3. Statelessness
The API does not write any stateful server sessions (like cookies, express-session, or server-side cache files tied to request session IDs). Every client request must travel with its own authorization info (via the `X-API-Key` header). The backend evaluates each request strictly in isolation based only on the current request headers and body.
