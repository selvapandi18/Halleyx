import { v4 as uuidv4 } from 'uuid';
import { ObjectId } from 'mongodb';
import bcryptjs from 'bcryptjs';
import { connectDB, getDB, disconnectDB } from '../utils/db.js';
import logger from '../utils/logger.js';

async function seed() {
  try {
    await connectDB();
    const db = getDB();

    logger.info('Starting MongoDB seeding...');

    // Clear existing data
    logger.info('Clearing existing collections...');
    await db.collection('executions').deleteMany({});
    await db.collection('rules').deleteMany({});
    await db.collection('steps').deleteMany({});
    await db.collection('workflows').deleteMany({});
    await db.collection('users').deleteMany({});

    // Create a sample user
    const userId = uuidv4();
    const hashedPassword = await bcryptjs.hash('password', 10);

    const user = {
      _id: new ObjectId(),
      id: userId,
      email: 'demo@example.com',
      password_hash: hashedPassword,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('users').insertOne(user);
    logger.info(`✓ Created demo user: demo@example.com`);

    // ===== Sample 1: Expense Approval Workflow =====
    const workflowId1 = uuidv4();
    const step1Id = uuidv4();
    const step2Id = uuidv4();
    const step3Id = uuidv4();
    const step4Id = uuidv4();

    const workflow1 = {
      _id: new ObjectId(),
      id: workflowId1,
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
      start_step_id: step1Id,
      created_by: userId,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('workflows').insertOne(workflow1);
    logger.info(`✓ Created workflow: Expense Approval`);

    // Steps for Expense Approval
    const steps1 = [
      {
        _id: new ObjectId(),
        id: step1Id,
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
      },
      {
        _id: new ObjectId(),
        id: step2Id,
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
      },
      {
        _id: new ObjectId(),
        id: step3Id,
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
      },
      {
        _id: new ObjectId(),
        id: step4Id,
        workflow_id: workflowId1,
        name: 'Task Rejection',
        step_type: 'task',
        step_order: 4,
        metadata: {
          instructions: 'Expense has been rejected'
        },
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await db.collection('steps').insertMany(steps1);
    logger.info(`✓ Created 4 steps for Expense Approval`);

    // Rules for Manager Approval step
    const rules1 = [
      {
        _id: new ObjectId(),
        id: uuidv4(),
        step_id: step1Id,
        workflow_id: workflowId1,
        condition: 'amount <= 1000',
        next_step_id: step2Id,
        priority: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        _id: new ObjectId(),
        id: uuidv4(),
        step_id: step1Id,
        workflow_id: workflowId1,
        condition: "amount > 1000 && country == 'US'",
        next_step_id: step3Id,
        priority: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        _id: new ObjectId(),
        id: uuidv4(),
        step_id: step1Id,
        workflow_id: workflowId1,
        condition: "amount > 1000 && country != 'US'",
        next_step_id: step4Id,
        priority: 3,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        _id: new ObjectId(),
        id: uuidv4(),
        step_id: step1Id,
        workflow_id: workflowId1,
        condition: 'DEFAULT',
        next_step_id: step4Id,
        priority: 100,
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    // Rules for Finance Notification (end)
    rules1.push({
      _id: new ObjectId(),
      id: uuidv4(),
      step_id: step2Id,
      workflow_id: workflowId1,
      condition: 'DEFAULT',
      next_step_id: null,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    });

    // Rules for CEO Approval (end)
    rules1.push({
      _id: new ObjectId(),
      id: uuidv4(),
      step_id: step3Id,
      workflow_id: workflowId1,
      condition: 'DEFAULT',
      next_step_id: null,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    });

    // Rules for Task Rejection (end)
    rules1.push({
      _id: new ObjectId(),
      id: uuidv4(),
      step_id: step4Id,
      workflow_id: workflowId1,
      condition: 'DEFAULT',
      next_step_id: null,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    });

    await db.collection('rules').insertMany(rules1);
    logger.info(`✓ Created rules for Expense Approval`);

    // ===== Sample 2: Employee Onboarding Workflow =====
    const workflowId2 = uuidv4();
    const stepA1Id = uuidv4();
    const stepA2Id = uuidv4();
    const stepA3Id = uuidv4();

    const workflow2 = {
      _id: new ObjectId(),
      id: workflowId2,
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
      start_step_id: stepA1Id,
      created_by: userId,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('workflows').insertOne(workflow2);
    logger.info(`✓ Created workflow: Employee Onboarding`);

    // Steps for Employee Onboarding
    const steps2 = [
      {
        _id: new ObjectId(),
        id: stepA1Id,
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
      },
      {
        _id: new ObjectId(),
        id: stepA2Id,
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
      },
      {
        _id: new ObjectId(),
        id: stepA3Id,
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
      }
    ];

    await db.collection('steps').insertMany(steps2);
    logger.info(`✓ Created 3 steps for Employee Onboarding`);

    // Rules for Employee Onboarding
    const rules2 = [
      {
        _id: new ObjectId(),
        id: uuidv4(),
        step_id: stepA1Id,
        workflow_id: workflowId2,
        condition: "department == 'engineering' || department == 'sales'",
        next_step_id: stepA2Id,
        priority: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        _id: new ObjectId(),
        id: uuidv4(),
        step_id: stepA1Id,
        workflow_id: workflowId2,
        condition: 'DEFAULT',
        next_step_id: stepA3Id,
        priority: 100,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        _id: new ObjectId(),
        id: uuidv4(),
        step_id: stepA2Id,
        workflow_id: workflowId2,
        condition: 'DEFAULT',
        next_step_id: stepA3Id,
        priority: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        _id: new ObjectId(),
        id: uuidv4(),
        step_id: stepA3Id,
        workflow_id: workflowId2,
        condition: 'DEFAULT',
        next_step_id: null,
        priority: 1,
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await db.collection('rules').insertMany(rules2);
    logger.info(`✓ Created rules for Employee Onboarding`);

    logger.info('✓ MongoDB seeding completed successfully!');
    console.log('\n✓ Sample Data Seeded:');
    console.log('  - User: demo@example.com / password');
    console.log('  - Workflow 1: Expense Approval (4 steps, 7 rules)');
    console.log('  - Workflow 2: Employee Onboarding (3 steps, 4 rules)');

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed', error);
    process.exit(1);
  }
}

seed();
