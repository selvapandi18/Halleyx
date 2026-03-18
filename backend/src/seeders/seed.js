// Fixed: require mongoose directly (not via models index) for standalone script
require('dotenv').config();

const mongoose = require('mongoose');

// Require models directly so Mongoose registers their schemas
const Workflow  = require('../models/Workflow');
const Step      = require('../models/Step');
const Rule      = require('../models/Rule');
const Execution = require('../models/Execution');

async function runSeed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB connected\n');

    // ── Delete all existing data ──────────────────────────────────────────────
    console.log('🗑  Clearing existing data…');
    await Rule.deleteMany({});       console.log('   ✓ Rules deleted');
    await Step.deleteMany({});       console.log('   ✓ Steps deleted');
    await Execution.deleteMany({});  console.log('   ✓ Executions deleted');
    await Workflow.deleteMany({});   console.log('   ✓ Workflows deleted\n');

    // ══════════════════════════════════════════════════════════════════════════
    // WORKFLOW 1: Expense Approval
    // ══════════════════════════════════════════════════════════════════════════
    console.log('📋 Creating Workflow 1: Expense Approval…');

    const wf1 = await Workflow.create({
      name:        'Expense Approval',
      description: 'Multi-level expense approval: Manager → Finance → CEO.',
      version:     1,
      is_active:   true,
      input_schema: {
        fields: [
          { name: 'amount',     type: 'number', required: true  },
          { name: 'country',    type: 'string', required: true  },
          { name: 'department', type: 'string', required: false },
          {
            name:           'priority',
            type:           'string',
            required:       true,
            allowed_values: ['High', 'Medium', 'Low']
          }
        ]
      }
    });
    console.log(`   ✓ Workflow created  _id: ${wf1._id}`);

    // ── Steps ─────────────────────────────────────────────────────────────────
    const wf1_s1 = await Step.create({
      workflow_id:   wf1._id.toString(),
      name:          'Manager Approval',
      step_type:     'approval',
      order:         1,
      allowed_roles: ['manager'],
      metadata: {
        assignee_email: 'manager@example.com',
        instructions:  'Review and approve or reject this expense request.'
      }
    });

    const wf1_s2 = await Step.create({
      workflow_id:   wf1._id.toString(),
      name:          'Finance Notification',
      step_type:     'notification',
      order:         2,
      allowed_roles: [],
      metadata: {
        channel:  'email',
        template: 'Expense of {amount} from {department} needs finance review'
      }
    });

    const wf1_s3 = await Step.create({
      workflow_id:   wf1._id.toString(),
      name:          'CEO Approval',
      step_type:     'approval',
      order:         3,
      allowed_roles: ['ceo'],
      metadata: {
        assignee_email: 'ceo@example.com',
        instructions:  'Final approval required for this expense.'
      }
    });

    const wf1_s4 = await Step.create({
      workflow_id:   wf1._id.toString(),
      name:          'Task Rejection',
      step_type:     'task',
      order:         4,
      allowed_roles: [],
      metadata: {
        instructions: 'Reject the expense request and notify the employee.'
      }
    });

    // Set start_step_id after all steps exist
    wf1.start_step_id = wf1_s1._id.toString();
    await wf1.save();
    console.log('   ✓ 4 steps created (start_step_id → Manager Approval)');

    // ── Rules — Manager Approval ──────────────────────────────────────────────
    await Rule.create({
      step_id:      wf1_s1._id.toString(),
      condition:    "amount > 100 && country == 'US' && priority == 'High'",
      next_step_id: wf1_s2._id.toString(),
      priority:     1,
      description:  'US high-value high-priority → Finance Notification'
    });
    await Rule.create({
      step_id:      wf1_s1._id.toString(),
      condition:    "amount <= 100 || department == 'HR'",
      next_step_id: wf1_s3._id.toString(),
      priority:     2,
      description:  'Small amount or HR dept → CEO Approval'
    });
    await Rule.create({
      step_id:      wf1_s1._id.toString(),
      condition:    "priority == 'Low' && country != 'US'",
      next_step_id: wf1_s4._id.toString(),
      priority:     3,
      description:  'Low priority non-US → Reject'
    });
    await Rule.create({
      step_id:      wf1_s1._id.toString(),
      condition:    'DEFAULT',
      next_step_id: wf1_s4._id.toString(),
      priority:     4,
      description:  'Default fallback → Reject'
    });

    // ── Rules — Finance Notification ──────────────────────────────────────────
    await Rule.create({
      step_id:      wf1_s2._id.toString(),
      condition:    'DEFAULT',
      next_step_id: wf1_s3._id.toString(),
      priority:     1,
      description:  'Always → CEO Approval'
    });

    // ── Rules — CEO Approval ──────────────────────────────────────────────────
    await Rule.create({
      step_id:      wf1_s3._id.toString(),
      condition:    'DEFAULT',
      next_step_id: null,
      priority:     1,
      description:  'Always → End Workflow'
    });

    // ── Rules — Task Rejection ────────────────────────────────────────────────
    await Rule.create({
      step_id:      wf1_s4._id.toString(),
      condition:    'DEFAULT',
      next_step_id: null,
      priority:     1,
      description:  'Always → End Workflow'
    });

    console.log('   ✓ 7 rules created');
    console.log('   ✅ Workflow 1 complete\n');

    // ══════════════════════════════════════════════════════════════════════════
    // WORKFLOW 2: Employee Onboarding
    // ══════════════════════════════════════════════════════════════════════════
    console.log('📋 Creating Workflow 2: Employee Onboarding…');

    const wf2 = await Workflow.create({
      name:        'Employee Onboarding',
      description: 'HR notification → IT setup → Welcome notification.',
      version:     1,
      is_active:   true,
      input_schema: {
        fields: [
          { name: 'employee_name', type: 'string', required: true },
          { name: 'department',    type: 'string', required: true },
          {
            name:           'role',
            type:           'string',
            required:       true,
            allowed_values: ['Engineer', 'Manager', 'Analyst']
          },
          { name: 'start_date', type: 'string', required: true }
        ]
      }
    });
    console.log(`   ✓ Workflow created  _id: ${wf2._id}`);

    // ── Steps ─────────────────────────────────────────────────────────────────
    const wf2_s1 = await Step.create({
      workflow_id:   wf2._id.toString(),
      name:          'HR Notification',
      step_type:     'notification',
      order:         1,
      allowed_roles: ['hr'],
      metadata: {
        channel:  'slack',
        template: 'New employee {employee_name} joining {department} as {role}'
      }
    });

    const wf2_s2 = await Step.create({
      workflow_id:   wf2._id.toString(),
      name:          'IT Setup Task',
      step_type:     'task',
      order:         2,
      allowed_roles: ['admin'],
      metadata: {
        instructions: 'Setup laptop, email account, and system access for new employee.'
      }
    });

    const wf2_s3 = await Step.create({
      workflow_id:   wf2._id.toString(),
      name:          'Welcome Notification',
      step_type:     'notification',
      order:         3,
      allowed_roles: [],
      metadata: {
        channel:  'email',
        template: 'Welcome {employee_name} to the team. Start date: {start_date}'
      }
    });

    // Set start_step_id
    wf2.start_step_id = wf2_s1._id.toString();
    await wf2.save();
    console.log('   ✓ 3 steps created (start_step_id → HR Notification)');

    // ── Rules — HR Notification ───────────────────────────────────────────────
    await Rule.create({
      step_id:      wf2_s1._id.toString(),
      condition:    "role == 'Manager'",
      next_step_id: wf2_s2._id.toString(),
      priority:     1,
      description:  'Manager role → IT Setup Task'
    });
    await Rule.create({
      step_id:      wf2_s1._id.toString(),
      condition:    "department == 'Engineering' && role == 'Engineer'",
      next_step_id: wf2_s2._id.toString(),
      priority:     2,
      description:  'Engineering Engineer → IT Setup Task'
    });
    await Rule.create({
      step_id:      wf2_s1._id.toString(),
      condition:    'DEFAULT',
      next_step_id: wf2_s3._id.toString(),
      priority:     3,
      description:  'All others → Welcome Notification'
    });

    // ── Rules — IT Setup Task ─────────────────────────────────────────────────
    await Rule.create({
      step_id:      wf2_s2._id.toString(),
      condition:    'DEFAULT',
      next_step_id: wf2_s3._id.toString(),
      priority:     1,
      description:  'Always → Welcome Notification'
    });

    // ── Rules — Welcome Notification ──────────────────────────────────────────
    await Rule.create({
      step_id:      wf2_s3._id.toString(),
      condition:    'DEFAULT',
      next_step_id: null,
      priority:     1,
      description:  'Always → End Workflow'
    });

    console.log('   ✓ 5 rules created');
    console.log('   ✅ Workflow 2 complete\n');

    // ── Summary ───────────────────────────────────────────────────────────────
    console.log('═══════════════════════════════════════════════════════');
    console.log('✅  SEED COMPLETED SUCCESSFULLY');
    console.log('═══════════════════════════════════════════════════════\n');
    console.log('Workflows:');
    console.log(`  Expense Approval    _id: ${wf1._id}`);
    console.log(`  Employee Onboarding _id: ${wf2._id}\n`);
    console.log('Start the backend then open:');
    console.log('  http://localhost:3000/workflows\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ SEED FAILED:', err.message);
    console.error(err.stack);
    try { await mongoose.disconnect(); } catch {}
    process.exit(1);
  }
}

runSeed();