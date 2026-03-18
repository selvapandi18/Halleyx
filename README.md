# Workflow Automation & Rule Engine

## Overview

A full-stack workflow automation platform that lets you design multi-step workflows,
attach conditional routing rules to each step, and execute them against dynamic input
data. The built-in rule engine evaluates conditions in real time, routes executions
through steps automatically, and pauses on approval steps waiting for human action.
Every execution is fully logged and auditable.

---

## Tech Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Backend   | Node.js, Express, PostgreSQL, Sequelize ORM     |
| Frontend  | React.js, TailwindCSS, React Router v6          |
| Auth      | JWT (jsonwebtoken)                              |
| DevOps    | Docker, Docker Compose                          |
| DnD       | @dnd-kit/core, @dnd-kit/sortable                |
| Toasts    | react-hot-toast                                 |
| Icons     | lucide-react                                    |

---

## Prerequisites

- Node.js v18 or higher
- PostgreSQL 15
- Docker and Docker Compose (optional but recommended)
- npm or yarn

---

## Quick Start with Docker
```bash
# 1. Clone the repository
git clone https://github.com/your-org/workflow-engine.git
cd workflow-engine

# 2. Start all services
docker-compose up --build

# 3. Seed sample data (in a second terminal)
docker exec workflow-backend node src/seeders/seed.js

# 4. Open the app
# Frontend: http://localhost:3000
# Backend:  http://localhost:5000/api/health
```

All three services (PostgreSQL, backend, frontend) start together.
The backend waits for PostgreSQL to be healthy before starting.

---

## Manual Setup Without Docker

### Backend Setup
```bash
# 1. Navigate to backend
cd backend

# 2. Install dependencies
npm install

# 3. Create .env file (copy the values below)
# See Environment Variables section

# 4. Create the PostgreSQL database
# Open psql and run: CREATE DATABASE workflow_engine;

# 5. Start the development server
npm run dev

# 6. Seed sample workflows and rules
npm run seed
```

### Frontend Setup
```bash
# 1. Navigate to frontend
cd frontend

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev

# 4. Open in browser
# http://localhost:3000
```

---

## Environment Variables

Create a `.env` file in the `backend/` directory with the following variables:

| Variable              | Description                        | Default          |
|-----------------------|------------------------------------|------------------|
| `PORT`                | Backend server port                | `5000`           |
| `DB_HOST`             | PostgreSQL host                    | `localhost`      |
| `DB_PORT`             | PostgreSQL port                    | `5432`           |
| `DB_NAME`             | Database name                      | `workflow_engine`|
| `DB_USER`             | Database user                      | `postgres`       |
| `DB_PASSWORD`         | Database password                  | `postgres`       |
| `JWT_SECRET`          | JWT signing secret                 | `supersecretkey` |
| `MAX_LOOP_ITERATIONS` | Loop guard — max visits per step   | `10`             |

---

## API Endpoints

### Health

| Method | Endpoint       | Description        |
|--------|----------------|--------------------|
| GET    | /api/health    | Health check       |

### Workflows

| Method | Endpoint                        | Description                     |
|--------|---------------------------------|---------------------------------|
| POST   | /api/workflows                  | Create workflow                 |
| GET    | /api/workflows                  | List workflows (paginated)      |
| GET    | /api/workflows/:id              | Get workflow with steps + rules |
| PUT    | /api/workflows/:id              | Update workflow (new version)   |
| DELETE | /api/workflows/:id              | Delete workflow and all data    |

### Steps

| Method | Endpoint                        | Description                     |
|--------|---------------------------------|---------------------------------|
| POST   | /api/workflows/:id/steps        | Add step to workflow            |
| GET    | /api/workflows/:id/steps        | List steps for workflow         |
| PUT    | /api/steps/:id                  | Update step                     |
| DELETE | /api/steps/:id                  | Delete step and its rules       |

### Rules

| Method | Endpoint                        | Description                     |
|--------|---------------------------------|---------------------------------|
| POST   | /api/steps/:id/rules            | Add rule to step                |
| GET    | /api/steps/:id/rules            | List rules for step             |
| PUT    | /api/rules/:id                  | Update rule                     |
| DELETE | /api/rules/:id                  | Delete rule                     |

### Executions

| Method | Endpoint                          | Description                     |
|--------|-----------------------------------|---------------------------------|
| POST   | /api/workflows/:id/execute        | Start execution                 |
| GET    | /api/executions                   | List executions (paginated)     |
| GET    | /api/executions/:id               | Get execution with full logs    |
| POST   | /api/executions/:id/cancel        | Cancel running execution        |
| POST   | /api/executions/:id/retry         | Retry failed execution          |
| POST   | /api/executions/:id/approve       | Approve or reject approval step |

---

## Rule Engine Design

### How Conditions Are Evaluated

Each step has an ordered list of rules. When an execution reaches a step, the rule
engine sorts all rules by `priority` (ascending) and evaluates each condition against
the execution's `inputData` object. The first rule whose condition evaluates to `true`
wins, and its `next_step_id` is used to route the execution to the next step.

### Supported Operators
```
Comparison:   ==  !=  >  <  >=  <=
Logical:      &&  ||
String:       contains(field, "value")
              startsWith(field, "prefix")
              endsWith(field, "suffix")
Special:      DEFAULT  (always returns true — used as fallback)
```

**Example conditions:**
```
amount > 100 && country == 'US' && priority == 'High'
amount <= 100 || department == 'HR'
contains(department, 'Finance')
startsWith(country, 'U')
endsWith(role, 'Manager')
DEFAULT
```

### DEFAULT Fallback Rule

A rule with the condition `DEFAULT` always evaluates to `true`. It acts as a catch-all
fallback. Only one DEFAULT rule is allowed per step. It should always be assigned the
lowest priority (highest number) so it only fires when no other condition matches.

### Loop Guard

The engine tracks how many times each step has been visited within a single execution
using the execution log length. If a step is visited more than `MAX_LOOP_ITERATIONS`
times, the execution is automatically marked as `failed` to prevent infinite loops.

### Step Types and Branching

| Step Type      | Behaviour                                                       |
|----------------|-----------------------------------------------------------------|
| `task`         | Rules evaluated → auto-advances to next step                   |
| `notification` | Logs notification → rules evaluated → auto-advances            |
| `approval`     | Rules evaluated → pauses → waits for human approve/reject call |

If no rule matches and no DEFAULT rule exists, the execution is marked `failed`.

---

## Sample Execution Walkthrough

**Workflow:** Expense Approval

**Input data:**
```json
{
  "amount": 250,
  "country": "US",
  "department": "Finance",
  "priority": "High"
}
```

**Execution flow:**

**Step 1 — Manager Approval** *(approval)*
- Rule 1: `amount > 100 && country == 'US' && priority == 'High'` → ✅ true
- Selected next step: Finance Notification
- Status: `pending` (waiting for human approval)
- After approval → continues to Step 2

**Step 2 — Finance Notification** *(notification)*
- Logs notification to email channel
- Rule 1: `DEFAULT` → ✅ true
- Selected next step: CEO Approval
- Status: `completed` (auto-advances)

**Step 3 — CEO Approval** *(approval)*
- Rule 1: `DEFAULT` → ✅ true
- Selected next step: null (end workflow)
- Status: `pending` (waiting for human approval)
- After approval → workflow ends

**Final Status:** `completed` ✅

---

## Project Structure
```
workflow-engine/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js        # Sequelize connection
│   │   │   └── config.js          # JWT secret, env vars
│   │   ├── models/
│   │   │   ├── index.js           # Associations + sync
│   │   │   ├── Workflow.js
│   │   │   ├── Step.js
│   │   │   ├── Rule.js
│   │   │   └── Execution.js
│   │   ├── routes/
│   │   │   ├── workflows.js
│   │   │   ├── steps.js
│   │   │   ├── rules.js
│   │   │   └── executions.js
│   │   ├── controllers/
│   │   │   ├── workflowController.js
│   │   │   ├── stepController.js
│   │   │   ├── ruleController.js
│   │   │   └── executionController.js
│   │   ├── services/
│   │   │   ├── ruleEngine.js      # Condition evaluator
│   │   │   └── executionService.js
│   │   ├── middleware/
│   │   │   ├── auth.js            # JWT middleware
│   │   │   ├── validate.js        # express-validator helper
│   │   │   └── errorHandler.js    # Global error handler
│   │   ├── migrations/
│   │   │   ├── 01-create-workflow.js
│   │   │   ├── 02-create-step.js
│   │   │   ├── 03-create-rule.js
│   │   │   └── 04-create-execution.js
│   │   ├── seeders/
│   │   │   └── seed.js            # Sample workflows
│   │   └── app.js                 # Express app setup
│   ├── .env
│   ├── .sequelizerc
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js           # Axios instance + API functions
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Table.jsx
│   │   │   ├── Modal.jsx
│   │   │   └── Loader.jsx
│   │   ├── pages/
│   │   │   ├── WorkflowList.jsx
│   │   │   ├── WorkflowEditor.jsx
│   │   │   ├── RuleEditor.jsx
│   │   │   ├── ExecutionPage.jsx
│   │   │   └── AuditLog.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## License

MIT