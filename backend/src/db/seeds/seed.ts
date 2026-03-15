import { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function seed(knex: Knex): Promise<void> {
  // Delete existing data
  await knex('executions').del();
  await knex('rules').del();
  await knex('steps').del();
  await knex('workflows').del();
  await knex('users').del();

  // Insert a sample user
  const userId = uuidv4();
  await knex('users').insert({
    id: userId,
    email: 'demo@example.com',
    password_hash: '$2a$10$vv9ZvqTDt.Wa3nFzXN5XrOP0xOE5V5H5x2ZvFx6K6BvYwqLlLTnwy', // "password" hashed
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  });

  // ===== Sample 1: Expense Approval Workflow =====
  const workflowId1 = uuidv4();
  await knex('workflows').insert({
    id: workflowId1,
    name: 'Expense Approval',
    description: 'Approves expenses based on amount and country',
    version: 1,
    is_active: true,
    input_schema: JSON.stringify({
      fields: [
        { name: 'amount', type: 'number', required: true, allowedValues: null },
        { name: 'country', type: 'string', required: true, allowedValues: ['US', 'EU', 'ASIA'] },
        { name: 'priority', type: 'string', required: false, allowedValues: ['low', 'high'] }
      ]
    }),
    created_by: userId,
    created_at: new Date(),
    updated_at: new Date()
  });

  // Steps for Expense Approval
  const step1Id = uuidv4();
  const step2Id = uuidv4();
  const step3Id = uuidv4();
  const step4Id = uuidv4();

  await knex('steps').insert([
    {
      id: step1Id,
      workflow_id: workflowId1,
      name: 'Manager Approval',
      step_type: 'approval',
      step_order: 1,
      metadata: JSON.stringify({
        assigneeEmail: 'manager@example.com',
        instructions: 'Review and approve expense request'
      }),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: step2Id,
      workflow_id: workflowId1,
      name: 'Finance Notification',
      step_type: 'notification',
      step_order: 2,
      metadata: JSON.stringify({
        notificationChannel: 'email',
        template: 'Expense Approved'
      }),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: step3Id,
      workflow_id: workflowId1,
      name: 'CEO Approval',
      step_type: 'approval',
      step_order: 3,
      metadata: JSON.stringify({
        assigneeEmail: 'ceo@example.com',
        instructions: 'Final approval for large expenses'
      }),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: step4Id,
      workflow_id: workflowId1,
      name: 'Task Rejection',
      step_type: 'task',
      step_order: 4,
      metadata: JSON.stringify({
        instructions: 'Expense has been rejected'
      }),
      created_at: new Date(),
      updated_at: new Date()
    }
  ]);

  // Update workflow start_step_id
  await knex('workflows').where('id', workflowId1).update({ start_step_id: step1Id });

  // Rules for Manager Approval step
  await knex('rules').insert([
    {
      id: uuidv4(),
      step_id: step1Id,
      condition: 'amount <= 1000',
      next_step_id: step2Id,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: uuidv4(),
      step_id: step1Id,
      condition: "amount > 1000 && country == 'US'",
      next_step_id: step3Id,
      priority: 2,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: uuidv4(),
      step_id: step1Id,
      condition: "amount > 1000 && country != 'US'",
      next_step_id: step4Id,
      priority: 3,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: uuidv4(),
      step_id: step1Id,
      condition: 'DEFAULT',
      next_step_id: step4Id,
      priority: 100,
      created_at: new Date(),
      updated_at: new Date()
    }
  ]);

  // Rules for Finance Notification step (goto end)
  await knex('rules').insert({
    id: uuidv4(),
    step_id: step2Id,
    condition: 'DEFAULT',
    next_step_id: null,
    priority: 1,
    created_at: new Date(),
    updated_at: new Date()
  });

  // Rules for CEO Approval step (goto end)
  await knex('rules').insert({
    id: uuidv4(),
    step_id: step3Id,
    condition: 'DEFAULT',
    next_step_id: null,
    priority: 1,
    created_at: new Date(),
    updated_at: new Date()
  });

  // Rules for Task Rejection step (end)
  await knex('rules').insert({
    id: uuidv4(),
    step_id: step4Id,
    condition: 'DEFAULT',
    next_step_id: null,
    priority: 1,
    created_at: new Date(),
    updated_at: new Date()
  });

  // ===== Sample 2: Employee Onboarding Workflow =====
  const workflowId2 = uuidv4();
  await knex('workflows').insert({
    id: workflowId2,
    name: 'Employee Onboarding',
    description: 'Onboards new employees based on department',
    version: 1,
    is_active: true,
    input_schema: JSON.stringify({
      fields: [
        { name: 'employeeName', type: 'string', required: true, allowedValues: null },
        { name: 'department', type: 'string', required: true, allowedValues: ['engineering', 'sales', 'hr'] },
        { name: 'role', type: 'string', required: true, allowedValues: null }
      ]
    }),
    created_by: userId,
    created_at: new Date(),
    updated_at: new Date()
  });

  // Steps for Employee Onboarding
  const stepA1Id = uuidv4();
  const stepA2Id = uuidv4();
  const stepA3Id = uuidv4();

  await knex('steps').insert([
    {
      id: stepA1Id,
      workflow_id: workflowId2,
      name: 'HR Notification',
      step_type: 'notification',
      step_order: 1,
      metadata: JSON.stringify({
        notificationChannel: 'email',
        template: 'New Employee Onboarding'
      }),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: stepA2Id,
      workflow_id: workflowId2,
      name: 'IT Setup Task',
      step_type: 'task',
      step_order: 2,
      metadata: JSON.stringify({
        assigneeEmail: 'it@example.com',
        instructions: 'Set up laptop, email, and access permissions'
      }),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: stepA3Id,
      workflow_id: workflowId2,
      name: 'Welcome Notification',
      step_type: 'notification',
      step_order: 3,
      metadata: JSON.stringify({
        notificationChannel: 'email',
        template: 'Welcome to the company'
      }),
      created_at: new Date(),
      updated_at: new Date()
    }
  ]);

  // Update workflow start_step_id
  await knex('workflows').where('id', workflowId2).update({ start_step_id: stepA1Id });

  // Rules for HR Notification step
  await knex('rules').insert([
    {
      id: uuidv4(),
      step_id: stepA1Id,
      condition: "department == 'engineering' || department == 'sales'",
      next_step_id: stepA2Id,
      priority: 1,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: uuidv4(),
      step_id: stepA1Id,
      condition: 'DEFAULT',
      next_step_id: stepA3Id,
      priority: 100,
      created_at: new Date(),
      updated_at: new Date()
    }
  ]);

  // Rules for IT Setup Task step (goto Welcome)
  await knex('rules').insert({
    id: uuidv4(),
    step_id: stepA2Id,
    condition: 'DEFAULT',
    next_step_id: stepA3Id,
    priority: 1,
    created_at: new Date(),
    updated_at: new Date()
  });

  // Rules for Welcome Notification step (end)
  await knex('rules').insert({
    id: uuidv4(),
    step_id: stepA3Id,
    condition: 'DEFAULT',
    next_step_id: null,
    priority: 1,
    created_at: new Date(),
    updated_at: new Date()
  });

  console.log('✓ Seeded 2 sample workflows with steps and rules');
}
