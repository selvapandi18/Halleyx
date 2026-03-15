import { Db } from 'mongodb';

/**
 * MongoDB Migration: 004_create_rules_collection
 * Creates the rules collection for workflow conditional logic
 */
export async function up(db: Db): Promise<void> {
  // Create rules collection with JSON Schema validation
  await db.createCollection('rules', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['step_id', 'condition', 'priority', 'created_at', 'updated_at'],
        properties: {
          _id: {
            bsonType: 'objectId'
          },
          step_id: {
            bsonType: 'objectId',
            description: 'Reference to steps._id'
          },
          condition: {
            bsonType: 'string',
            minLength: 1,
            maxLength: 1000,
            description: 'Rule condition expression or "DEFAULT" for fallback'
          },
          next_step_id: {
            oneOf: [
              { bsonType: 'objectId' },
              { bsonType: 'null' }
            ],
            description: 'Reference to steps._id (null = end workflow)'
          },
          priority: {
            bsonType: 'int',
            minimum: 0,
            description: 'Rule priority (lower = higher priority = evaluated first)'
          },
          created_at: {
            bsonType: 'date',
            description: 'Rule creation timestamp'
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
  await db.collection('rules').createIndex({ step_id: 1 });
  await db.collection('rules').createIndex({ step_id: 1, priority: 1 }); // Evaluation order
  await db.collection('rules').createIndex({ next_step_id: 1 }); // Trace routing

  // Unique constraint: one rule per condition per step
  await db.collection('rules').createIndex(
    { step_id: 1, condition: 1 },
    { unique: true }
  );

  console.log('✓ Created rules collection');
}

export async function down(db: Db): Promise<void> {
  await db.collection('rules').drop();
  console.log('✓ Dropped rules collection');
}
