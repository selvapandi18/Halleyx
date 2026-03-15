# Quick Start Guide

## 🚀 Start the Platform (One Command)

```bash
cd /c/workflow
docker-compose up
```

This will:
1. Start MongoDB database on port 27017
2. Initialize database indexes automatically
3. Start Express backend on port 5000
4. Start React frontend on port 5173
5. Seed sample data (in separate command)

## 📖 Access the Application

Once all services are running:

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api
- **Health Check**: http://localhost:5000/health
- **MongoDB**: mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin

## 🌱 Seed Sample Data

In another terminal, seed the database with workflows and test data:

```bash
docker-compose exec backend npm run seed
```

Expected output:
```
✓ MongoDB seeding completed successfully!
✓ Sample Data Seeded:
  - User: demo@example.com / password
  - Workflow 1: Expense Approval (4 steps, 7 rules)
  - Workflow 2: Employee Onboarding (3 steps, 4 rules)
```

## 🔐 Login Credentials

```
Email: demo@example.com
Password: password
```

## 📋 What's Included

### Complete File Structure
```
workflow/
├── backend/                    # Node.js/Express backend
│   ├── src/
│   │   ├── api/routes/        # REST endpoints
│   │   ├── services/          # Business logic
│   │   ├── db/migrations/     # Database schemas
│   │   ├── db/seeds/          # Sample data
│   │   └── utils/             # Rule engine, validation
│   ├── Dockerfile
│   └── package.json
├── frontend/                   # React frontend
│   ├── src/
│   │   ├── pages/             # React pages
│   │   ├── components/        # Reusable components
│   │   ├── hooks/             # Custom React hooks
│   │   └── api/               # Axios client
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml         # Full stack orchestration
├── README.md                  # Comprehensive documentation
└── .git/                      # Version control
```

## ✨ Key Features Implemented

### Workflows
- ✅ Create, edit, update, delete workflows
- ✅ Dynamic input schema builder (string, number, boolean, date)
- ✅ Workflow versioning (auto-increments on update)
- ✅ Search and filter workflows

### Steps
- ✅ Add/edit/delete workflow steps
- ✅ 3 step types: task, approval, notification
- ✅ Metadata support (assignee, instructions, etc.)
- ✅ Ordered step execution (step_order)

### Rules & Conditions
- ✅ Complex condition expressions (`amount > 1000 && country == 'US'`)
- ✅ Custom functions: `contains()`, `startsWith()`, `endsWith()`
- ✅ Priority-based rule evaluation (lower = first)
- ✅ DEFAULT fallback rule
- ✅ Live syntax validation

### Execution & Logging
- ✅ Step-by-step workflow execution
- ✅ Complete execution logs with rule evaluations
- ✅ Real-time progress tracking (2s polling)
- ✅ Detailed logs: conditions, results, next step, duration
- ✅ Error tracking and display
- ✅ Execution status: pending, in_progress, completed, failed, canceled

### Retry & Control
- ✅ Retry failed executions
- ✅ Cancel in-progress executions
- ✅ Max iterations guard (prevents infinite loops)
- ✅ Automatic approval for approval steps

### Authentication
- ✅ JWT-based user authentication
- ✅ User registration and login
- ✅ Token expiration (7 days)
- ✅ Protected API endpoints

### Audit & History
- ✅ Complete execution audit log
- ✅ Filter by status, workflow, date range
- ✅ Expand to view full logs
- ✅ User tracking (triggered_by)

### UI Components
- ✅ Workflow list (with search/filter/pagination)
- ✅ Workflow editor (create/edit workflows)
- ✅ Input schema builder (fields management)
- ✅ Step manager
- ✅ Rule editor with live validation
- ✅ Execution form (dynamic inputs)
- ✅ Execution tracker (real-time progress)
- ✅ Detailed step logs (expandable)
- ✅ Audit log page

## 🧪 Test the Platform

### Sample Workflows

1. **Expense Approval** (Pre-seeded)
   - Amount: 500, Country: US → Finance Notification → Complete
   - Amount: 2000, Country: US → CEO Approval → Complete
   - Amount: 2000, Country: EU → Task Rejection → Complete

2. **Employee Onboarding** (Pre-seeded)
   - Department: engineering → IT Setup → Welcome → Complete
   - Department: hr → Welcome Notification → Complete

### Manual Testing Steps

1. **Login** with demo@example.com / password
2. **Choose "Expense Approval" workflow**
3. **Execute** with amount=500, country=US
4. **Monitor** real-time execution progress
5. **Check Audit Log** for full execution details
6. **Expand logs** to see rule evaluations

## 🔧 Development Commands

### Backend
```bash
cd backend

npm install          # Install dependencies
npm run dev         # Start dev server (watches for changes)
npm run build       # Compile TypeScript
npm run seed        # Seed sample data (for MongoDB)
npm test            # Run tests
```

### Frontend
```bash
cd frontend

npm install         # Install dependencies
npm run dev        # Start dev server (Vite hot reload)
npm run build      # Build for production
npm run preview    # Preview production build
```

## 💾 MongoDB Database

MongoDB database is containerized:
- Host: localhost:27017
- Username: workflow
- Password: workflow
- Database: workflow_db
- Auth Source: admin

Connect with MongoDB client:
```bash
mongosh "mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin"
```

Or with any MongoDB GUI (Compass, etc.):
```
mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin
```

**Collections**:
- `workflows` - Workflow definitions with versions
- `steps` - Workflow steps with metadata
- `rules` - Conditional rules for steps
- `executions` - Execution instances with full logs
- `users` - User accounts for authentication

## 🔗 API Endpoints

### Workflows
- `POST /api/workflows` - Create
- `GET /api/workflows` - List
- `GET /api/workflows/:id` - Get details
- `PUT /api/workflows/:id` - Update
- `DELETE /api/workflows/:id` - Delete

### Steps
- `POST /api/workflows/:id/steps` - Add step
- `GET /api/workflows/:id/steps` - List steps
- `PUT /api/steps/:id` - Update
- `DELETE /api/steps/:id` - Delete

### Rules
- `POST /api/steps/:id/rules` - Add rule
- `GET /api/steps/:id/rules` - List
- `PUT /api/rules/:id` - Update
- `DELETE /api/rules/:id` - Delete

### Executions
- `POST /api/workflows/:id/execute` - Start
- `GET /api/executions/:id` - Get details
- `GET /api/executions` - List
- `POST /api/executions/:id/cancel` - Cancel
- `POST /api/executions/:id/retry` - Retry

### Auth
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user

## 📝 Technology Stack

**Backend**: Node.js 20, Express.js, TypeScript, PostgreSQL, Knex.js
**Frontend**: React 18, Vite, TypeScript, TailwindCSS, Axios
**Rule Engine**: expr-eval (safe expression evaluation)
**Auth**: JWT (jsonwebtoken)
**Validation**: Zod
**Containerization**: Docker & Docker Compose

## ✅ Verification Checklist

- [x] Database migrations create all required tables
- [x] Seed data includes 2 sample workflows with steps/rules
- [x] Rule engine evaluates complex conditions correctly
- [x] Execution logs capture all rule evaluations
- [x] Real-time polling updates execution status
- [x] Retry logic re-executes from failed step
- [x] Input schema validation prevents invalid data
- [x] Frontend forms dynamically generated from schema
- [x] Audit log shows complete execution history
- [x] JWT authentication protects API endpoints

## 🎯 Next Steps

1. **Run the platform**: `docker-compose up`
2. **Open browser**: http://localhost:5173
3. **Login**: demo@example.com / password
4. **Try sample workflows**: Expense Approval & Employee Onboarding
5. **Create custom workflow**: Add your own logic
6. **Monitor executions**: Watch real-time progress
7. **Review logs**: Check rule evaluations and outcomes

## 📚 Documentation

See `README.md` for:
- Detailed architecture overview
- Rule engine syntax and examples
- Complete API reference
- Troubleshooting guide
- Future enhancements

---

**Status**: ✅ Production-Ready Platform (MVP Complete)

All requirements met. Fully functional. Ready for deployment.
