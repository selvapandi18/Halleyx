# MongoDB Database Schema & Migrations

## 📊 MongoDB Collections Overview

The Workflow Automation Platform can run on **MongoDB** as an alternative to PostgreSQL. All 5 collections use JSON Schema validation for data integrity.

### Collections Structure

```
MongoDB Collections:
├── users                (Authentication)
├── workflows            (Workflow definitions)
├── steps                (Workflow steps)
├── rules                (Conditional rules)
├── executions           (Execution history)
└── _migrations          (Migration tracking)
```

---

## 🗂️ Collection Specifications

### 1. **users** Collection

User accounts for authentication and access control.

```json
{
  "_id": ObjectId,
  "email": "user@example.com",           // unique
  "password_hash": "bcryptjs_hash",
  "is_active": true,
  "created_at": ISODate("2025-03-15T10:00:00Z"),
  "updated_at": ISODate("2025-03-15T10:00:00Z")
}
```

**Indexes**:
- `email` (unique)
- `is_active`

**Validation**:
- Email must match regex pattern
- password_hash required
- All fields required for document

---

### 2. **workflows** Collection

Workflow definitions with versioning support.

```json
{
  "_id": ObjectId,
  "name": "Expense Approval",           // unique per user
  "description": "Routes expenses...",
  "version": 1,
  "is_active": true,
  "input_schema": {
    "fields": [
      {
        "name": "amount",
        "type": "number",
        "required": true,
        "allowedValues": null
      },
      {
        "name": "country",
        "type": "string",
        "required": true,
        "allowedValues": ["US", "EU", "ASIA"]
      }
    ]
  },
  "start_step_id": ObjectId,            // reference to steps._id
  "created_by": ObjectId,               // reference to users._id
  "created_at": ISODate("2025-03-15T10:00:00Z"),
  "updated_at": ISODate("2025-03-15T10:00:00Z")
}
```

**Indexes**:
- `created_at` (descending) - list workflows by time
- `is_active` - filter active workflows
- `created_by` - user's workflows
- `name` (text) - full-text search

**Validation**:
- name: minLength 1, maxLength 255
- version: integer >= 1
- input_schema.fields: array of field objects

---

### 3. **steps** Collection

Workflow steps executed in sequence.

```json
{
  "_id": ObjectId,
  "workflow_id": ObjectId,              // reference to workflows._id
  "name": "Manager Approval",
  "step_type": "approval",              // enum: task, approval, notification
  "step_order": 1,
  "metadata": {
    "assigneeEmail": "manager@example.com",
    "notificationChannel": "email",
    "template": "ApprovalTemplate",
    "instructions": "Review and approve",
    "approvers": ["user@example.com"]
  },
  "created_at": ISODate("2025-03-15T10:00:00Z"),
  "updated_at": ISODate("2025-03-15T10:00:00Z")
}
```

**Indexes**:
- `workflow_id` - find workflow's steps
- `step_type` - filter by type
- `workflow_id + step_order` (unique) - enforce one step per order
- `workflow_id + step_order` (compound) - ordered retrieval

**Validation**:
- step_type: enum ['task', 'approval', 'notification']
- step_order: integer >= 1
- metadata: flexible object

---

### 4. **rules** Collection

Conditional rules for determining next step.

```json
{
  "_id": ObjectId,
  "step_id": ObjectId,                  // reference to steps._id
  "condition": "amount > 1000 && country == 'US'",  // or "DEFAULT"
  "next_step_id": ObjectId,             // reference to steps._id, null = end
  "priority": 1,                        // lower = higher priority
  "created_at": ISODate("2025-03-15T10:00:00Z"),
  "updated_at": ISODate("2025-03-15T10:00:00Z")
}
```

**Indexes**:
- `step_id` - find step's rules
- `step_id + priority` (ascending) - evaluation order
- `step_id + condition` (unique) - one rule per condition per step
- `next_step_id` - trace routing

**Validation**:
- condition: minLength 1, maxLength 1000
- priority: integer >= 0
- Condition "DEFAULT" for fallback rule

---

### 5. **executions** Collection

Workflow execution records and audit trail.

```json
{
  "_id": ObjectId,
  "workflow_id": ObjectId,              // reference to workflows._id
  "workflow_version": 1,
  "status": "completed",                // enum: pending, in_progress, completed, failed, canceled
  "data": {
    "amount": 500,
    "country": "US",
    "priority": "high"
  },
  "logs": [
    {
      "stepId": ObjectId,
      "stepName": "Manager Approval",
      "stepType": "approval",
      "rules": [
        {
          "condition": "amount > 100",
          "result": true,
          "nextStepId": ObjectId
        }
      ],
      "selectedNextStepId": ObjectId,
      "status": "completed",
      "timestamp": ISODate("2025-03-15T10:30:00Z"),
      "error": null,
      "durationMs": 125,
      "approvalStatus": "approved"
    }
  ],
  "current_step_id": null,              // null when complete
  "retries": 0,
  "max_iterations": 50,
  "iteration_count": 2,
  "triggered_by": ObjectId,             // reference to users._id
  "started_at": ISODate("2025-03-15T10:00:00Z"),
  "ended_at": ISODate("2025-03-15T10:30:00Z"),
  "created_at": ISODate("2025-03-15T10:00:00Z"),
  "updated_at": ISODate("2025-03-15T10:30:00Z")
}
```

**Indexes** (Performance Critical):
- `workflow_id` - find execution history
- `status` - filter by status
- `triggered_by` - user's executions
- `created_at` (descending) - recent first
- `workflow_id + status` - combined query
- `created_at + status` - paginate with filter

**Optional TTL Index** (auto-cleanup):
```javascript
db.executions.createIndex(
  { created_at: 1 },
  { expireAfterSeconds: 7776000 }  // 90 days
);
```

**Validation**:
- status: enum ['pending', 'in_progress', 'completed', 'failed', 'canceled']
- logs: array of step log objects
- data: flexible object
- durationMs: integer >= 0

---

## 🚀 MongoDB Setup & Migration

### Installation

1. **Install MongoDB** (locally or Docker)

```bash
# Using Docker
docker run -d \
  -e MONGO_INITDB_ROOT_USERNAME=workflow \
  -e MONGO_INITDB_ROOT_PASSWORD=workflow \
  -e MONGO_INITDB_DATABASE=workflow_db \
  -p 27017:27017 \
  --name mongodb \
  mongo:7.0-alpine
```

2. **Set Environment Variables**

```bash
export MONGODB_URI="mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin"
export DB_NAME="workflow_db"
export DATABASE_TYPE="mongodb"  # or "postgres"
```

3. **Run Migrations**

```bash
# Make sure migrations are compiled
npm run build

# Run MongoDB migrations
tsx src/db/mongo-migrate.ts up

# Check migration status
tsx src/db/mongo-migrate.ts status

# Rollback last migration
tsx src/db/mongo-migrate.ts down

# Rollback multiple migrations
tsx src/db/mongo-migrate.ts down 3
```

4. **Seed Sample Data**

```bash
npm run seed:mongo
```

---

## 📋 Migration Files

All MongoDB migrations are in `/backend/src/db/migrations-mongo/`:

| File | Purpose | Command |
|------|---------|---------|
| `001_create_users.ts` | Users collection + indexes | `npm run develop` |
| `002_create_workflows.ts` | Workflows collection | Auto-runs |
| `003_create_steps.ts` | Steps collection | Auto-runs |
| `004_create_rules.ts` | Rules collection | Auto-runs |
| `005_create_executions.ts` | Executions collection (CRITICAL) | Auto-runs |

**Migration Runner**: `/backend/src/db/mongo-migrate.ts`

---

## 🔄 Comparison: PostgreSQL vs MongoDB

| Feature | PostgreSQL | MongoDB |
|---------|-----------|---------|
| **Schema** | Structured, enforced | Flexible, JSON validated |
| **Joins** | FOREIGN KEY, JOIN | References + application joins |
| **Scaling** | Vertical, complex replication | Horizontal, native sharding |
| **Transactions** | ACID, full support | ACID (v4.0+), limited |
| **Complex Queries** | Powerful (JOINs, aggregates) | Aggregation pipeline |
| **Indexing** | B-tree, covering | B-tree, text, geospatial |
| **Storage** | Optimized columnar | Document storage |
| **Learning Curve** | Moderate | Moderate |
| **Best For** | Relational, complex queries | Document, flexible schema |

---

## 🔗 Relationships in MongoDB

Unlike PostgreSQL's explicit foreign keys, MongoDB uses **logical references**:

### User → Workflow
```javascript
// In workflows collection:
{
  _id: ObjectId,
  created_by: ObjectId  // reference to users._id
}
```

### Workflow → Steps
```javascript
// In steps collection:
{
  _id: ObjectId,
  workflow_id: ObjectId  // reference to workflows._id
}

// In workflows collection:
{
  _id: ObjectId,
  start_step_id: ObjectId  // reference to steps._id
}
```

### Step → Rules
```javascript
// In rules collection:
{
  _id: ObjectId,
  step_id: ObjectId,      // reference to steps._id
  next_step_id: ObjectId  // reference to steps._id (recursive)
}
```

### Workflow → Executions
```javascript
// In executions collection:
{
  _id: ObjectId,
  workflow_id: ObjectId,  // reference to workflows._id
  current_step_id: ObjectId,  // reference to steps._id
  triggered_by: ObjectId  // reference to users._id
}
```

**Data Integrity**:
- Rely on application-level validation
- MongoDB doesn't enforce foreign keys (unlike PostgreSQL)
- Must validate references in application code

---

## 🧠 Data Consistency Strategies

### Referential Integrity
```typescript
// Before inserting a step:
const workflow = await db.collection('workflows').findOne({ _id: workflowId });
if (!workflow) throw new Error('Workflow not found');

// Before inserting a rule:
const step = await db.collection('steps').findOne({ _id: stepId });
if (!step) throw new Error('Step not found');
```

### Cascading Deletes (Manual)
Unlike PostgreSQL's ON DELETE CASCADE, MongoDB requires manual handling:

```typescript
// Delete workflow
async function deleteWorkflow(workflowId: ObjectId) {
  // Delete rules (cascade from steps)
  const steps = await db.collection('steps').find({ workflow_id: workflowId });
  for (const step of steps) {
    await db.collection('rules').deleteMany({ step_id: step._id });
  }

  // Delete steps
  await db.collection('steps').deleteMany({ workflow_id: workflowId });

  // Delete executions
  await db.collection('executions').deleteMany({ workflow_id: workflowId });

  // Delete workflow
  await db.collection('workflows').deleteOne({ _id: workflowId });
}
```

---

## 📊 Query Examples

### Find Workflow with Steps & Rules
```javascript
// MongoDB aggregation pipeline
db.workflows.aggregate([
  { $match: { _id: ObjectId("...") } },
  {
    $lookup: {
      from: 'steps',
      localField: '_id',
      foreignField: 'workflow_id',
      as: 'steps'
    }
  },
  {
    $lookup: {
      from: 'rules',
      localField: 'steps._id',
      foreignField: 'step_id',
      as: 'rules'
    }
  }
]);
```

### List Recent Executions with Status
```javascript
db.executions.find()
  .sort({ created_at: -1 })
  .limit(50)
  .toArray();
```

### Find Failed Executions
```javascript
db.executions.find({ status: 'failed' })
  .sort({ created_at: -1 })
  .toArray();
```

### Count Steps per Workflow
```javascript
db.steps.aggregate([
  {
    $group: {
      _id: '$workflow_id',
      count: { $sum: 1 }
    }
  },
  { $sort: { count: -1 } }
]);
```

---

## 🔐 Validation & Constraints

### Unique Constraints (Enforced)
```
users: email (unique)
steps: (workflow_id, step_order) (unique)
rules: (step_id, condition) (unique)
```

### Check Constraints (Via JSON Schema)
```
step_type: must be one of ['task', 'approval', 'notification']
status: must be one of ['pending', 'in_progress', 'completed', 'failed', 'canceled']
priority: must be >= 0
step_order: must be >= 1
```

---

## ⚡ Performance Optimization

### Index Strategy for Executions (Most Critical)

**Execute Query Pattern**:
```javascript
// Find executions for a workflow
db.executions
  .find({ workflow_id: ObjectId, status: { $in: ['in_progress', 'pending'] } })
  .sort({ created_at: -1 })
```

**Best Indexes**:
- `{ workflow_id: 1, status: 1 }` - Most common query
- `{ created_at: -1 }` - Pagination, recent first
- `{ status: 1 }` - Filter by status alone
- `{ triggered_by: 1 }` - User's executions

### Query Optimization Tips

1. **Use compound indexes for common queries**
   ```javascript
   db.executions.createIndex({ workflow_id: 1, status: 1 });
   ```

2. **Avoid collection scans**
   ```javascript
   // Bad: no index on workflow_id
   db.steps.find({ workflow_id: id });

   // Good: indexed
   ```

3. **Projection to reduce data transfer**
   ```javascript
   db.executions.find(
     { status: 'completed' },
     { projection: { logs: 0 } }  // Exclude large logs
   );
   ```

4. **Aggregation pipeline for complex queries**
   ```javascript
   db.steps.aggregate([
     { $match: { workflow_id: id } },
     { $sort: { step_order: 1 } }
   ]);
   ```

---

## 🔍 Monitoring

### Check Collection Stats
```javascript
db.executions.stats();

// Output shows:
// - count: number of documents
// - size: data size in bytes
// - avgObjSize: average document size
// - storageSize: allocated space
// - indexSizes: index costs
```

### List Indexes
```javascript
db.executions.getIndexes();
```

### Monitor Slow Queries
```javascript
db.setProfilingLevel(1, { slowms: 100 });
db.system.profile.find().sort({ ts: -1 }).limit(5);
```

---

## 🚨 Troubleshooting

### Connection Issues
```bash
# Test connection
mongosh "mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin"

# Check MongoDB status
docker ps | grep mongodb
docker logs mongodb
```

### Migration Failures
```bash
# Check migration status
tsx src/db/mongo-migrate.ts status

# View migration tracking collection
mongosh
> use workflow_db
> db._migrations.find().pretty()
```

### Orphaned References
```javascript
// Find workflows with non-existent start_step
db.workflows.find({
  start_step_id: {
    $nin: db.steps.find({}, { _id: 1 }).toArray().map(s => s._id)
  }
});
```

### Cascade Delete Issues
```javascript
// Find rules pointing to deleted steps
db.rules.find({
  step_id: {
    $nin: db.steps.find({}, { _id: 1 }).toArray().map(s => s._id)
  }
});

// Clean up orphaned rules
db.rules.deleteMany({
  step_id: {
    $nin: db.steps.find({}, { _id: 1 }).toArray().map(s => s._id)
  }
});
```

---

## 📈 Scaling Considerations

### Sharding (Horizontal Scaling)
```javascript
// Shard executions by workflow_id for better distribution
sh.shardCollection("workflow_db.executions", { workflow_id: 1 });
```

### Replication (High Availability)
```javascript
// Use MongoDB ReplicaSet (usually 3 nodes)
// Connection string includes replSet:
mongodb://user:pwd@host1,host2,host3/db?replSet=rs0
```

### Backup & Restore
```bash
# Backup
mongodump --uri="mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin" --out=./backup

# Restore
mongorestore --uri="mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin" ./backup
```

---

## ✅ Verification Checklist

- [x] All 5 collections created with validation
- [x] Indexes created for performance
- [x] Unique constraints enforced
- [x] JSON Schema validation applied
- [x] Migrations track applied changes
- [x] Seed data includes 2 sample workflows
- [x] TTL index optional for auto-cleanup
- [x] Aggregation pipelines for complex queries
- [x] Connection pooling configured
- [x] Error handling for referential integrity

---

## 🔄 Switching Between PostgreSQL & MongoDB

Set environment variable before starting:

```bash
# Use PostgreSQL (default)
export DATABASE_TYPE=postgres
npm run dev

# Use MongoDB
export DATABASE_TYPE=mongodb
npm run dev
```

Backend automatically detects and routes to correct database layer.

---

## 📚 Resources

- [MongoDB Official Docs](https://docs.mongodb.com)
- [JSON Schema Validation](https://docs.mongodb.com/manual/core/schema-validation/)
- [Aggregation Pipeline](https://docs.mongodb.com/manual/core/aggregation-pipeline/)
- [Index Strategies](https://docs.mongodb.com/manual/core/indexes/)
