import { Db } from 'mongodb';

/**
 * MongoDB Migration: 005_create_executions_collection
 * Creates the executions collection for workflow execution audit trail
 */
export async function up(db: Db): Promise<void> {
  // Create executions collection with JSON Schema validation
  await db.createCollection('executions', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['workflow_id', 'workflow_version', 'status', 'data', 'logs', 'created_at', 'updated_at'],
        properties: {
          _id: {
            bsonType: 'objectId'
          },
          workflow_id: {
            bsonType: 'objectId',
            description: 'Reference to workflows._id'
          },
          workflow_version: {
            bsonType: 'int',
            minimum: 1,
            description: 'Which version of workflow was executed'
          },
          status: {
            enum: ['pending', 'in_progress', 'completed', 'failed', 'canceled'],
            description: 'Execution status'
          },
          data: {
            bsonType: 'object',
            description: 'Input values for the execution'
          },
          logs: {
            bsonType: 'array',
            description: 'Step-by-step execution logs',
            items: {
              bsonType: 'object',
              properties: {
                stepId: { bsonType: 'objectId' },
                stepName: { bsonType: 'string' },
                stepType: { enum: ['task', 'approval', 'notification'] },
                rules: { bsonType: 'array' },
                selectedNextStepId: {
                  oneOf: [
                    { bsonType: 'objectId' },
                    { bsonType: 'null' }
                  ]
                },
                status: { enum: ['pending', 'in_progress', 'completed', 'failed'] },
                timestamp: { bsonType: 'date' },
                error: {
                  oneOf: [
                    { bsonType: 'string' },
                    { bsonType: 'null' }
                  ]
                },
                durationMs: { bsonType: 'int' },
                approvalStatus: { enum: ['approved', 'rejected'] }
              }
            }
          },
          current_step_id: {
            oneOf: [
              { bsonType: 'objectId' },
              { bsonType: 'null' }
            ],
            description: 'Reference to steps._id (current step being executed)'
          },
          retries: {
            bsonType: 'int',
            minimum: 0,
            description: 'Number of retries'
          },
          max_iterations: {
            bsonType: 'int',
            minimum: 1,
            description: 'Guard against infinite loops'
          },
          iteration_count: {
            bsonType: 'int',
            minimum: 0,
            description: 'Current iteration count'
          },
          triggered_by: {
            oneOf: [
              { bsonType: 'objectId' },
              { bsonType: 'null' }
            ],
            description: 'Reference to users._id (who triggered execution)'
          },
          started_at: {
            oneOf: [
              { bsonType: 'date' },
              { bsonType: 'null' }
            ],
            description: 'Execution start time'
          },
          ended_at: {
            oneOf: [
              { bsonType: 'date' },
              { bsonType: 'null' }
            ],
            description: 'Execution end time'
          },
          created_at: {
            bsonType: 'date',
            description: 'Record creation timestamp'
          },
          updated_at: {
            bsonType: 'date',
            description: 'Last update timestamp'
          }
        },
        additionalProperties: false
      }
    }
  });

  // Indexes for common queries (CRITICAL for performance)
  await db.collection('executions').createIndex({ workflow_id: 1 });
  await db.collection('executions').createIndex({ status: 1 });
  await db.collection('executions').createIndex({ triggered_by: 1 });
  await db.collection('executions').createIndex({ created_at: -1 }); // Most recent first

  // Composite indexes for common combined queries
  await db.collection('executions').createIndex({ workflow_id: 1, status: 1 });
  await db.collection('executions').createIndex({ created_at: -1, status: 1 }); // Recent + filterable

  // TTL index: auto-delete old executions after 90 days (optional)
  // Uncomment if you want auto-cleanup:
  // await db.collection('executions').createIndex(
  //   { created_at: 1 },
  //   { expireAfterSeconds: 7776000 } // 90 days
  // );

  console.log('✓ Created executions collection');
}

export async function down(db: Db): Promise<void> {
  await db.collection('executions').drop();
  console.log('✓ Dropped executions collection');
}
