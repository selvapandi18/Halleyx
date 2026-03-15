import { MongoClient, ObjectId } from 'mongodb';
import bcryptjs from 'bcryptjs';
import logger from '../../utils/logger.js';

/**
 * MongoDB Seed Script
 * Populates the database with sample workflows and data
 */

const connectionString = process.env.MONGODB_URI || 'mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin';
const dbName = process.env.DB_NAME || 'workflow_db';

async function seed() {
  const client = new MongoClient(connectionString);

  try {
    await client.connect();
    const db = client.db(dbName);

    console.log('🌱 Seeding MongoDB...\n');

    // Clear existing data
    console.log('Clearing existing collections...');
    try {
      await db.collection('users').deleteMany({});
      await db.collection('workflows').deleteMany({});
      await db.collection('steps').deleteMany({});
      await db.collection('rules').deleteMany({});
      await db.collection('executions').deleteMany({});
    } catch (error) {
      // Collections might not exist yet
    }

    // ===== USERS =====
    console.log('Creating users...');
    const passwordHash = await bcryptjs.hash('password', 10);
    const userResult = await db.collection('users').insertOne({
      email: 'demo@example.com',
      password_hash: passwordHash,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    });
    const userId = userResult.insertedId;
    console.log(`✓ Created user: demo@example.com`);

    // ===== WORKFLOW 1: Expense Approval =====
    console.log('\nCreating Expense Approval workflow...');
    const workflowResult1 = await db.collection('workflows').insertOne({
      name: 'Expense Approval',
      description: 'Approves expenses based on amount and country',
      version: 1,
      is_active: true,
      input_schema: {
        fields: [
          { name: 'amount', type: 'number', required: true, allowedValues: null },
          { name: 'country', type: 'string', required: true, allowedValues: ['US', 'EU', 'ASIA'] },
          { name: 'priority', type: 'string', required: false, allowedValues: ['low', 'high'] }
        ]
      },
      created_by: userId,
      created_at: new Date(),
      updated_at: new Date()
    });
    const workflowId1 = workflowResult1.insertedId;

    // Steps for Expense Approval
    console.log('Creating steps...');
    const step1Result = await db.collection('steps').insertOne({
      workflow_id: workflowId1,
      name: 'Manager Approval',
      step_type: 'approval',
      step_order: 1,
      metadata: {
        assigneeEmail: 'manager@example.com',
        instructions: 'Review and approve expense request'
      },
      created_at: new Date(),
      updated_at: new Date()
    });
    const step1Id = step1Result.insertedId;

    const step2Result = await db.collection('steps').insertOne({
      workflow_id: workflowId1,
      name: 'Finance Notification',
      step_type: 'notification',
      step_order: 2,
      metadata: {
        notificationChannel: 'email',
        template: 'Expense Approved'
      },
      created_at: new Date(),
      updated_at: new Date()
    });
    const step2Id = step2Result.insertedId;

    const step3Result = await db.collection('steps').insertOne({
      workflow_id: workflowId1,
      name: 'CEO Approval',
      step_type: 'approval',
      step_order: 3,
      metadata: {
        assigneeEmail: 'ceo@example.com',
        instructions: 'Final approval for large expenses'
      },
      created_at: new Date(),
      updated_at: new Date()
    });
    const step3Id = step3Result.insertedId;

    const step4Result = await db.collection('steps').insertOne({
      workflow_id: workflowId1,
      name: 'Task Rejection',
      step_type: 'task',
      step_order: 4,
      metadata: {
        instructions: 'Expense has been rejected'
      },
      created_at: new Date(),
      updated_at: new Date()
    });
    const step4Id = step4Result.insertedId;

    // Update workflow with start_step_id
    await db.collection('workflows').updateOne(
      { _id: workflowId1 },
      { $set: { start_step_id: step1Id } }
    );

    // Rules for Manager Approval step
    console.log('Creating rules...');
    await db.collection('rules').insertMany([
      {
        step_id: step1Id,
        condition: 'amount <= 1000',
        next_step_id: step2Id,
        priority: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        step_id: step1Id,
        condition: "amount > 1000 && country == 'US'",
        next_step_id: step3Id,
        priority: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        step_id: step1Id,
        condition: "amount > 1000 && country != 'US'",
        next_step_id: step4Id,
        priority: 3,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        step_id: step1Id,
        condition: 'DEFAULT',
        next_step_id: step4Id,
        priority: 100,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);

    // Rules for Finance Notification (goto end)
    await db.collection('rules').insertOne({
      step_id: step2Id,
      condition: 'DEFAULT',
      next_step_id: null,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    });

    // Rules for CEO Approval (goto end)
    await db.collection('rules').insertOne({
      step_id: step3Id,
      condition: 'DEFAULT',
      next_step_id: null,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    });

    // Rules for Task Rejection (end)
    await db.collection('rules').insertOne({
      step_id: step4Id,
      condition: 'DEFAULT',
      next_step_id: null,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    });

    console.log('✓ Created Expense Approval workflow with steps and rules');

    // ===== WORKFLOW 2: Employee Onboarding =====
    console.log('\nCreating Employee Onboarding workflow...');
    const workflowResult2 = await db.collection('workflows').insertOne({
      name: 'Employee Onboarding',
      description: 'Onboards new employees based on department',
      version: 1,
      is_active: true,
      input_schema: {
        fields: [
          { name: 'employeeName', type: 'string', required: true, allowedValues: null },
          { name: 'department', type: 'string', required: true, allowedValues: ['engineering', 'sales', 'hr'] },
          { name: 'role', type: 'string', required: true, allowedValues: null }
        ]
      },
      created_by: userId,
      created_at: new Date(),
      updated_at: new Date()
    });
    const workflowId2 = workflowResult2.insertedId;

    // Steps for Employee Onboarding
    const stepA1Result = await db.collection('steps').insertOne({
      workflow_id: workflowId2,
      name: 'HR Notification',
      step_type: 'notification',
      step_order: 1,
      metadata: {
        notificationChannel: 'email',
        template: 'New Employee Onboarding'
      },
      created_at: new Date(),
      updated_at: new Date()
    });
    const stepA1Id = stepA1Result.insertedId;

    const stepA2Result = await db.collection('steps').insertOne({
      workflow_id: workflowId2,
      name: 'IT Setup Task',
      step_type: 'task',
      step_order: 2,
      metadata: {
        assigneeEmail: 'it@example.com',
        instructions: 'Set up laptop, email, and access permissions'
      },
      created_at: new Date(),
      updated_at: new Date()
    });
    const stepA2Id = stepA2Result.insertedId;

    const stepA3Result = await db.collection('steps').insertOne({
      workflow_id: workflowId2,
      name: 'Welcome Notification',
      step_type: 'notification',
      step_order: 3,
      metadata: {
        notificationChannel: 'email',
        template: 'Welcome to the company'
      },
      created_at: new Date(),
      updated_at: new Date()
    });
    const stepA3Id = stepA3Result.insertedId;

    // Update workflow with start_step_id
    await db.collection('workflows').updateOne(
      { _id: workflowId2 },
      { $set: { start_step_id: stepA1Id } }
    );

    // Rules for HR Notification
    await db.collection('rules').insertMany([
      {
        step_id: stepA1Id,
        condition: "department == 'engineering' || department == 'sales'",
        next_step_id: stepA2Id,
        priority: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        step_id: stepA1Id,
        condition: 'DEFAULT',
        next_step_id: stepA3Id,
        priority: 100,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);

    // Rules for IT Setup Task
    await db.collection('rules').insertOne({
      step_id: stepA2Id,
      condition: 'DEFAULT',
      next_step_id: stepA3Id,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    });

    // Rules for Welcome Notification (end)
    await db.collection('rules').insertOne({
      step_id: stepA3Id,
      condition: 'DEFAULT',
      next_step_id: null,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    });

    console.log('✓ Created Employee Onboarding workflow');

    console.log('\n✅ Seeding completed successfully!');
    console.log('  - 1 user created (demo@example.com / password)');
    console.log('  - 2 workflows created with steps and rules');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await client.close();
  }
}

// Run seed
seed().catch(error => {
  logger.error('Seed script failed', error);
  process.exit(1);
});
