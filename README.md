# Workflow Automation & Rule Engine Platform

A complete full-stack workflow automation platform that allows users to design multi-step workflows, define conditional rules, execute processes, and track every step with detailed logs. The system includes an advanced rule engine with support for complex conditional logic, step branching, and workflow versioning. **Now powered by MongoDB!**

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
- **Database**: MongoDB 7.0 (native driver, no ORM)
- **Rule Engine**: expr-eval (safe, sandboxed expression evaluation)
- **Authentication**: JWT (jsonwebtoken)
- **Input Validation**: Zod schema validation

### Frontend
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite 5
- **Styling**: TailwindCSS 3
- **HTTP Client**: Axios
- **State Management**: React Context API + Hooks
- **Form Handling**: React Hook Form + Zod

### Why MongoDB?

✅ **Flexible Schema**: No migrations needed - BSON documents adapt to changes
✅ **Nested Documents**: Rules, steps, and logs stored naturally in document structures
✅ **Native Arrays**: Execution logs are BSON arrays (no separate tables)
✅ **Performance**: Reduced ORM overhead with direct document operations
✅ **Scalability**: Built-in replication and sharding support
✅ **Developer Experience**: JavaScript-like queries with MongoDB driver

### Database Collections

See full schema documentation in [README.md](./README.md#database-schema-mongodb-collections).

## 🚀 Quick Start

### Option 1: Docker Compose (Recommended)

```bash
# Start MongoDB, backend, and frontend
cd /c/workflow
docker-compose up

# In another terminal, seed the database
docker-compose exec backend npm run seed
```

**Access the Application**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- MongoDB: mongodb://localhost:27017 (username: workflow, password: workflow)

**Login Credentials**
- Email: `demo@example.com`
- Password: `password`

### Option 2: Local Development

#### Prerequisites
- Node.js 20+
- MongoDB 7.0 (local or Docker)
- npm or yarn

#### Backend Setup
```bash
cd backend
cp .env.example .env

# Update .env for your MongoDB instance:
# MONGODB_URI=mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin
# MONGODB_HOST=localhost
# MONGODB_PORT=27017
# MONGODB_USER=workflow
# MONGODB_PASSWORD=workflow
# MONGODB_DATABASE=workflow_db

npm install
npm run seed            # Seed sample data
npm run dev             # Start dev server on port 5000
```

#### Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev             # Start dev server on port 5173
```

Open http://localhost:5173 in your browser.

## MongoDB Collections Schema

### Workflows Collection
```javascript
{
  _id: ObjectId(),
  id: "uuid",
  name: "Expense Approval",
  description: "...",
  version: 1,
  is_active: true,
  input_schema: {
    fields: [{
      name: "amount",
      type: "number",
      required: true,
      allowedValues: null
    }]
  },
  start_step_id: "step-uuid",
  created_by: "user-uuid",
  created_at: ISODate(),
  updated_at: ISODate()
}
```

### Steps Collection
```javascript
{
  _id: ObjectId(),
  id: "uuid",
  workflow_id: "workflow-uuid",
  name: "Manager Approval",
  step_type: "approval",
  step_order: 1,
  metadata: {
    assigneeEmail: "manager@example.com",
    instructions: "Review and approve"
  },
  created_at: ISODate(),
  updated_at: ISODate()
}
```

### Rules Collection
```javascript
{
  _id: ObjectId(),
  id: "uuid",
  step_id: "step-uuid",
  workflow_id: "workflow-uuid",
  condition: "amount > 1000 && country == 'US'",
  next_step_id: "next-step-uuid" || null,
  priority: 1,
  created_at: ISODate(),
  updated_at: ISODate()
}
```

### Executions Collection
```javascript
{
  _id: ObjectId(),
  id: "uuid",
  workflow_id: "workflow-uuid",
  workflow_version: 1,
  status: "completed",
  data: {
    amount: 500,
    country: "US"
  },
  logs: [{
    stepId: "step-uuid",
    stepName: "Manager Approval",
    stepType: "approval",
    rules: [{
      condition: "amount > 1000",
      result: false,
      nextStepId: "next-uuid"
    }],
    selectedNextStepId: "finance-step-uuid",
    status: "completed",
    timestamp: ISODate(),
    durationMs: 125,
    approvalStatus: "approved"
  }],
  current_step_id: null,
  retries: 0,
  max_iterations: 50,
  iteration_count: 2,
  triggered_by: "user-uuid",
  started_at: ISODate(),
  ended_at: ISODate(),
  created_at: ISODate(),
  updated_at: ISODate()
}
```

### Users Collection
```javascript
{
  _id: ObjectId(),
  id: "uuid",
  email: "demo@example.com",
  password_hash: "bcrypt-hash",
  is_active: true,
  created_at: ISODate(),
  updated_at: ISODate()
}
```

## 📖 Usage Guide

### 1. Workflow Creation

Navigate to **Workflows** and click **New Workflow**.
- **Name**: Workflow identifier
- **Description**: Optional description
- **Input Fields**: Define data that workflows accept (type, required, allowed values)

### 2. Step Management

Add steps to your workflow (one minimum):
- **Name**: Step identifier
- **Type**: `task`, `approval`, or `notification`
- **Metadata**: Assignee email, instructions, template, etc.

### 3. Rule Configuration

For each step, define rules that determine next steps:
- **Condition**: Expression like `amount > 1000 && country == 'US'`
- **Priority**: Lower numbers evaluate first
- **Next Step**: Where to go if condition matches
- **DEFAULT Rule**: Fallback rule (must exist)

### 4. Workflow Execution

1. Click play icon or navigate to **Execute**
2. Fill in dynamic form fields
3. Click **Execute Workflow**
4. Monitor real-time progress
5. View complete logs with rule evaluations
6. **Retry** failed executions

### 5. Audit Log

View all executions with:
- Status, duration, triggered by
- Input data and step-by-step progress
- Rule evaluations and results
- Filter by status or date range

## 📋 Pre-seeded Workflows

### 1. Expense Approval (4 steps, 7 rules)
Route expenses based on amount and country:
- Amount ≤ 1000 → Finance
- Amount > 1000 & US → CEO
- Others → Rejection

**Test**: `{ "amount": 500, "country": "US" }`

### 2. Employee Onboarding (3 steps, 4 rules)
Route onboarding based on department:
- Engineering/Sales → IT Setup
- Others → Welcome

**Test**: `{ "employeeName": "John", "department": "engineering", "role": "Dev" }`

## 🔧 Rule Engine

### Operators
```
Comparison: ==  !=  >  <  >=  <=
Logical:    &&  ||
Functions:  contains()  startsWith()  endsWith()
```

### Examples
```javascript
amount > 1000                                    // Simple
amount > 1000 && country == 'US'               // Complex
priority == 'high' || amount > 5000            // OR logic
contains(approvers, 'john@example.com')        // Array check
startsWith(email, 'admin')                     // String match
```

## 📊 API Endpoints

### Workflows
- `POST /api/workflows` - Create
- `GET /api/workflows` - List (search, pagination)
- `GET /api/workflows/:id` - Get with steps & rules
- `PUT /api/workflows/:id` - Update (auto-version)
- `DELETE /api/workflows/:id` - Delete

### Steps
- `POST /api/workflows/:id/steps` - Add
- `GET /api/workflows/:id/steps` - List
- `PUT /api/steps/:id` - Update
- `DELETE /api/steps/:id` - Delete

### Rules
- `POST /api/steps/:id/rules` - Add
- `GET /api/steps/:id/rules` - List
- `PUT /api/rules/:id` - Update
- `DELETE /api/rules/:id` - Delete

### Executions
- `POST /api/workflows/:id/execute` - Start
- `GET /api/executions/:id` - Get with logs
- `GET /api/executions` - List
- `POST /api/executions/:id/cancel` - Cancel
- `POST /api/executions/:id/retry` - Retry

### Auth
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user

## 🚨 Troubleshooting

### MongoDB Connection
```bash
# Check MongoDB is running
docker ps | grep mongodb

# Check logs
docker-compose logs mongodb
```

### Seed Data
```bash
# Reseed database
docker-compose exec backend npm run seed
```

### Frontend Issues
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### API Errors
- Check JWT token in browser localStorage
- Re-login if needed (7-day expiration)
- Check backend logs for detailed errors

## 🔮 Future Enhancements

- WebSocket real-time updates
- Advanced rule builder UI
- Workflow visualization
- Email notifications
- Slack/Teams integration
- Analytics dashboard
- Step rollback capability
- Parallel step execution
- Workflow templates
- Import/export workflows

## 📝 License

MIT

## 🤝 Support

For issues, see the code comments and inline documentation.
