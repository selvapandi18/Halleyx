import { Db } from 'mongodb';

/**
 * MongoDB Migration: 003_create_steps_collection
 * Creates the steps collection for workflow steps/stages
 */
export async function up(db: Db): Promise<void> {
  // Create steps collection with JSON Schema validation
  await db.createCollection('steps', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['workflow_id', 'name', 'step_type', 'step_order', 'metadata', 'created_at', 'updated_at'],
        properties: {
          _id: {
            bsonType: 'objectId'
          },
          workflow_id: {
            bsonType: 'objectId',
            description: 'Reference to workflows._id'
          },
          name: {
            bsonType: 'string',
            minLength: 1,
            maxLength: 255,
            description: 'Step name/identifier'
          },
          step_type: {
            enum: ['task', 'approval', 'notification'],
            description: 'Type of step'
          },
          step_order: {
            bsonType: 'int',
            minimum: 1,
            description: 'Execution order within workflow'
          },
          metadata: {
            bsonType: 'object',
            description: 'Step-specific configuration',
            properties: {
              assigneeEmail: { bsonType: 'string' },
              notificationChannel: {
                enum: ['email', 'slack', 'webhook', null]
              },
              template: { bsonType: 'string' },
              instructions: { bsonType: 'string' },
              approvers: {
                bsonType: 'array',
                items: { bsonType: 'string' }
              }
            }
          },
          created_at: {
            bsonType: 'date',
            description: 'Step creation timestamp'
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

  // Indexes for common queries
  await db.collection('steps').createIndex({ workflow_id: 1 });
  await db.collection('steps').createIndex({ step_type: 1 });
  await db.collection('steps').createIndex({ workflow_id: 1, step_order: 1 }); // Composite index

  // Unique constraint: one step per order within a workflow
  await db.collection('steps').createIndex(
    { workflow_id: 1, step_order: 1 },
    { unique: true }
  );

  console.log('✓ Created steps collection');
}

export async function down(db: Db): Promise<void> {
  await db.collection('steps').drop();
  console.log('✓ Dropped steps collection');
}
