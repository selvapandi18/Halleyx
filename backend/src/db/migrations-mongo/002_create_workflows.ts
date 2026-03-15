import { Db } from 'mongodb';

/**
 * MongoDB Migration: 002_create_workflows_collection
 * Creates the workflows collection with versioning support
 */
export async function up(db: Db): Promise<void> {
  // Create workflows collection with JSON Schema validation
  await db.createCollection('workflows', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['name', 'version', 'is_active', 'input_schema', 'created_at', 'updated_at'],
        properties: {
          _id: {
            bsonType: 'objectId'
          },
          name: {
            bsonType: 'string',
            minLength: 1,
            maxLength: 255,
            description: 'Workflow name'
          },
          description: {
            bsonType: 'string',
            description: 'Optional workflow description'
          },
          version: {
            bsonType: 'int',
            minimum: 1,
            description: 'Workflow version (auto-increments on update)'
          },
          is_active: {
            bsonType: 'bool',
            description: 'Workflow active status'
          },
          input_schema: {
            bsonType: 'object',
            description: 'Input field definitions',
            properties: {
              fields: {
                bsonType: 'array',
                items: {
                  bsonType: 'object',
                  properties: {
                    name: { bsonType: 'string' },
                    type: {
                      enum: ['string', 'number', 'boolean', 'date']
                    },
                    required: { bsonType: 'bool' },
                    allowedValues: {
                      oneOf: [
                        { bsonType: 'null' },
                        { bsonType: 'array' }
                      ]
                    }
                  }
                }
              }
            }
          },
          start_step_id: {
            bsonType: 'objectId',
            description: 'Reference to first step (reference to steps._id)'
          },
          created_by: {
            bsonType: 'objectId',
            description: 'Reference to user who created (reference to users._id)'
          },
          created_at: {
            bsonType: 'date',
            description: 'Workflow creation timestamp'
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
  await db.collection('workflows').createIndex({ created_at: -1 });
  await db.collection('workflows').createIndex({ is_active: 1 });
  await db.collection('workflows').createIndex({ created_by: 1 });
  await db.collection('workflows').createIndex({ name: 'text' }); // Full-text search

  console.log('✓ Created workflows collection');
}

export async function down(db: Db): Promise<void> {
  await db.collection('workflows').drop();
  console.log('✓ Dropped workflows collection');
}
