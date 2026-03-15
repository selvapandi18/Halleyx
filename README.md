# Workflow Automation & Rule Engine Platform

A complete full-stack workflow automation platform that allows users to design multi-step workflows, define conditional rules, execute processes, and track every step with detailed logs. The system includes an advanced rule engine with support for complex conditional logic, step branching, and workflow versioning.

## 🎯 Features

- **Workflow Management**: Create, edit, and manage multi-step workflows
- **Dynamic Input Schemas**: Define custom input fields with validation (string, number, boolean, date)
- **Step Types**: Support for task, approval, and notification steps
- **Advanced Rule Engine**: Conditional rule evaluation with support for:
  - Comparison operators: `==`, `!=`, `>`, `<`, `>=`, `<=`
  - Logical operators: `&&`, `||`
  - String functions: `contains()`, `startsWith()`, `endsWith()`
  - Custom functions and DEFAULT fallback rule
- **Workflow Execution**: Step-by-step execution with full logging and rule evaluation tracking
- **Execution History**: Complete audit log of all executions with detailed logs
- **Real-time Tracking**: Poll-based real-time updates of workflow execution progress
- **Retry Logic**: Retry failed steps without re-executing successful ones
- **User Authentication**: JWT-based authentication with user registration and login
- **Version Control**: Automatic workflow versioning on updates

## 🏗️ Architecture

### Backend
- **Framework**: Node.js + Express.js
- **Language**: TypeScript 5
- **Database**: PostgreSQL 15 with Knex.js
- **Rule Engine**: expr-eval (safe, sandboxed expression evaluation)
- **Authentication**: JWT (jsonwebtoken)
- **Input Validation**: Zod schema validation
- **Database Migrations**: Knex migrations for schema management

### Frontend
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite 5
- **Styling**: TailwindCSS 3
- **HTTP Client**: Axios
- **State Management**: React Context API + Hooks
- **Form Handling**: React Hook Form + Zod

### Database Schema

#### Workflows
```sql
- id UUID PRIMARY KEY
- name VARCHAR(255)
- description TEXT
- version INTEGER (auto-increments on update)
- is_active BOOLEAN
- input_schema JSONB (field definitions)
- start_step_id UUID FK -> Steps
- created_by UUID FK -> Users
- created_at, updated_at TIMESTAMP
```

#### Steps
```sql
- id UUID PRIMARY KEY
- workflow_id UUID FK -> Workflows
- name VARCHAR(255)
- step_type ENUM('task', 'approval', 'notification')
- step_order INTEGER
- metadata JSONB (assignee_email, instructions, etc.)
- created_at, updated_at TIMESTAMP
```

#### Rules
```sql
- id UUID PRIMARY KEY
- step_id UUID FK -> Steps
- condition VARCHAR(1000) (e.g., "amount > 100 && country == 'US'" or "DEFAULT")
- next_step_id UUID FK -> Steps (nullable = end workflow)
- priority INTEGER (lower = higher priority)
- created_at, updated_at TIMESTAMP
```

#### Executions
```sql
- id UUID PRIMARY KEY
- workflow_id UUID FK -> Workflows
- workflow_version INTEGER
- status ENUM('pending', 'in_progress', 'completed', 'failed', 'canceled')
- data JSONB (input values)
- logs JSONB (array of step execution logs)
- current_step_id UUID FK -> Steps
- retries INTEGER
- max_iterations INTEGER (guard against infinite loops)
- iteration_count INTEGER
- triggered_by UUID (user who triggered)
- started_at, ended_at TIMESTAMP
```

#### Users
```sql
- id UUID PRIMARY KEY
- email VARCHAR(255) UNIQUE
- password_hash VARCHAR
- is_active BOOLEAN
- created_at, updated_at TIMESTAMP
```

## 🚀 Quick Start

### Option 1: Docker Compose (Recommended)

1. **Clone and Setup**
   ```bash
   cd /c/workflow
   docker-compose up -d
   ```

2. **Run Migrations & Seed Data**
   ```bash
   # Wait for PostgreSQL to be ready, then:
   docker-compose exec backend npm run migrate
   docker-compose exec backend npm run seed
   ```

3. **Access the Application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000
   - Login Credentials:
     - Email: `demo@example.com`
     - Password: `password`

### Option 2: Local Development

#### Prerequisites
- Node.js 20+
- PostgreSQL 15+
- npm or yarn

#### Backend Setup
```bash
cd backend
cp .env.example .env
npm install

# Update .env with your PostgreSQL credentials
# DB_HOST=localhost
# DB_USER=workflow
# DB_PASSWORD=workflow
# DB_NAME=workflow_db

npm run migrate        # Run database migrations
npm run seed          # Seed sample data
npm run dev           # Start dev server on port 5000
```

#### Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install

# Update .env if needed:
# VITE_API_URL=http://localhost:5000

npm run dev           # Start dev server on port 5173
```

Open http://localhost:5173 in your browser.

## 📖 Usage Guide

### 1. Workflow Creation

Navigate to **Workflows** and click **New Workflow**.

- **Name**: Workflow identifier
- **Description**: Optional description
- **Input Fields**: Define the data that workflows will accept:
  - Field name, type (string/number/boolean/date)
  - Mark required fields
  - Optionally limit values to a dropdown list

### 2. Step Management

Add steps to your workflow (one minimum):
- **Name**: Step identifier
- **Type**:
  - `task`: Manual task (auto-completes)
  - `approval`: Approval step (auto-approves in current version)
  - `notification`: Notification step
- **Metadata**: Assignee email, instructions, template, etc.

### 3. Rule Configuration

For each step, define rules that determine the next step:
- **Condition**: Expression evaluating against workflow data
  - Example: `amount > 1000 && country == 'US'`
  - Supports: `==`, `!=`, `>`, `<`, `>=`, `<=`, `&&`, `||`
  - Functions: `contains(field, value)`, `startsWith()`, `endsWith()`
- **Priority**: Lower numbers evaluate first
- **Next Step**: Where to go if condition matches
- **DEFAULT Rule**: Fallback if no other rules match

### 4. Workflow Execution

Click the play icon on a workflow or navigate to **Execute**:
1. Fill in dynamic form fields based on input_schema
2. Click **Execute Workflow**
3. Monitor real-time progress:
   - Current step status
   - Rule evaluations (which rules matched/failed)
   - Step duration
   - Errors (if any)
4. View complete logs:
   - All evaluated rules
   - Next step selected
   - Rule evaluation results
5. **Retry**: If execution fails, click **Retry** to re-run from the failed step

### 5. Audit Log

View all executions:
- Status, duration, triggered by
- Expand to see input data
- View all step-by-step logs
- Filter by status or date range

## 📋 Sample Workflows (Pre-seeded)

### 1. Expense Approval
**Purpose**: Route expense requests based on amount and country

**Steps**:
1. Manager Approval (approval)
2. Finance Notification (notification)
3. CEO Approval (approval)
4. Task Rejection (task)

**Rules**:
- `amount <= 1000` → Finance Notification
- `amount > 1000 && country == 'US'` → CEO Approval
- `amount > 1000 && country != 'US'` → Task Rejection
- `DEFAULT` → Task Rejection

**Test Input**:
```json
{
  "amount": 500,
  "country": "US",
  "priority": "high"
}
```

**Expected**: Manager Approval → Finance Notification → Complete

### 2. Employee Onboarding
**Purpose**: Route onboarding based on department

**Steps**:
1. HR Notification (notification)
2. IT Setup Task (task)
3. Welcome Notification (notification)

**Rules**:
- `department == 'engineering' || department == 'sales'` → IT Setup Task
- `DEFAULT` → Welcome Notification

**Test Input**:
```json
{
  "employeeName": "John Doe",
  "department": "engineering",
  "role": "Software Engineer"
}
```

**Expected**: HR Notification → IT Setup Task → Welcome Notification → Complete

## 🔧 Rule Engine Deep Dive

### Expression Syntax

The rule engine uses `expr-eval` library for safe evaluation. All expressions are sandboxed and cannot access system functions.

#### Supported Operators
```
Comparison: ==  !=  >  <  >=  <=
Logical:    &&  ||
```

#### Custom Functions
```javascript
contains(field, value)       // Array includes or string contains
startsWith(field, value)     // String starts with prefix
endsWith(field, value)       // String ends with suffix
```

#### Examples
```
// Simple comparison
amount > 1000
status == 'active'

// Logical operators
amount > 1000 && country == 'US'
priority == 'high' || amount > 5000

// String functions
contains(approvers, 'john@example.com')
startsWith(email, 'admin')
endsWith(fileType, '.pdf')

// Complex expressions
amount > 1000 && country == 'US' || priority == 'urgent'
```

### Rule Evaluation Flow

1. **Collect Rules** for current step, ordered by priority (ascending)
2. **Evaluate Each Rule** against execution data
3. **Log Evaluation** (condition, result: true/false)
4. **First Match Wins** - use its next_step_id
5. **No Match?** → Try DEFAULT rule if it exists
6. **No DEFAULT?** → Step fails, mark execution as failed
7. **Transition** to next_step_id or complete if null

### Preventing Infinite Loops

Each execution has `max_iterations` (default: 50) guard:
- Increments on each step transition
- If exceeded, execution marked as failed
- Prevents workflows that loop back indefinitely

## 🔐 Authentication

The platform uses JWT-based authentication:

### Registration
```bash
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

### Login
```bash
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

Response includes JWT token - automatically stored in localStorage.

### Token Usage
All API requests automatically include:
```
Authorization: Bearer <jwt_token>
```

Token expires in 7 days.

## 📊 API Endpoints

### Workflows
```
POST   /api/workflows                    - Create workflow
GET    /api/workflows                    - List workflows (search, pagination)
GET    /api/workflows/:id                - Get workflow with steps & rules
PUT    /api/workflows/:id                - Update workflow (auto-increment version)
DELETE /api/workflows/:id                - Delete workflow
```

### Steps
```
POST   /api/workflows/:workflow_id/steps - Add step
GET    /api/workflows/:workflow_id/steps - List steps
PUT    /api/steps/:id                    - Update step
DELETE /api/steps/:id                    - Delete step
```

### Rules
```
POST   /api/steps/:step_id/rules         - Add rule
GET    /api/steps/:step_id/rules         - List rules (sorted by priority)
PUT    /api/rules/:id                    - Update rule
DELETE /api/rules/:id                    - Delete rule
```

### Executions
```
POST   /api/workflows/:workflow_id/execute - Start execution
GET    /api/executions/:id               - Get execution with logs
GET    /api/executions                   - List executions (filter, pagination)
POST   /api/executions/:id/cancel        - Cancel execution
POST   /api/executions/:id/retry         - Retry failed step
```

### Authentication
```
POST   /api/auth/register                - Register new user
POST   /api/auth/login                   - Login user
GET    /api/auth/me                      - Get current user
```

## 🧪 Testing End-to-End

### Manual Test Walkthrough

1. **Login** with demo@example.com / password

2. **Execute "Expense Approval" workflow**:
   - Amount: 500
   - Country: US
   - Priority: high
   - Expected: Goes to Finance Notification automatically

3. **Execute "Employee Onboarding"**:
   - Name: Alice Johnson
   - Department: engineering
   - Role: Senior Developer
   - Expected: Follows engineering route → IT Setup

4. **Check Audit Log**:
   - See all executions
   - View step-by-step logs
   - Confirm rule evaluations were logged

5. **Create Custom Workflow**:
   - Add approval step
   - Create rules with complex conditions
   - Execute and verify correct routing

### Debugging Execution Logs

Expand any execution in Audit Log to see:
- **Input Data**: Exact values passed
- **Steps**: Each step executed
  - Rules evaluated (✓ matched, ✗ didn't match)
  - Duration
  - Status (completed/failed)
  - Any errors

## 🚨 Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL is running
docker ps | grep postgres

# Check logs
docker-compose logs postgres
```

### Backend Migration Failures
```bash
# Rollback migrations
npm run migrate:rollback

# Reapply
npm run migrate
```

### Frontend Not Loading
```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### API Authentication Errors
- Check token in localStorage via browser DevTools
- Logout and re-login
- Token expires after 7 days

## 📈 Performance Considerations

- **Max Iterations Guard**: Default 50 steps per execution
- **Polling Interval**: 2 seconds for real-time updates (configurable)
- **Database Indexes**: Executions (workflow_id, status), Steps (workflow_id)
- **JSON Storage**: Metadata and logs stored as JSONB for flexibility

## 🔮 Future Enhancements

- WebSocket real-time updates instead of polling
- Step execution history and rollback
- Workflow import/export (JSON)
- Advanced rule builder UI with visual editor
- Conditional branching visualization
- Email notifications on approval steps
- Slack/Teams integration
- Workflow analytics and insights
- Manual step approval through API
- Step dependencies and parallel execution
- Workflow templates and cloning

## 📝 License

MIT

## 🤝 Support

For issues or questions, refer to the code comments and inline documentation throughout the codebase.
