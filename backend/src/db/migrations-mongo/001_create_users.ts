import { Db } from 'mongodb';

/**
 * MongoDB Migration: 001_create_users_collection
 * Creates the users collection with validation schema
 */
export async function up(db: Db): Promise<void> {
  // Create users collection with JSON Schema validation
  await db.createCollection('users', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['email', 'password_hash', 'is_active', 'created_at', 'updated_at'],
        properties: {
          _id: {
            bsonType: 'objectId'
          },
          email: {
            bsonType: 'string',
            pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
            description: 'User email address (unique)'
          },
          password_hash: {
            bsonType: 'string',
            description: 'Bcryptjs hashed password'
          },
          is_active: {
            bsonType: 'bool',
            description: 'Account active status'
          },
          created_at: {
            bsonType: 'date',
            description: 'Account creation timestamp'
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

  // Create unique index on email
  await db.collection('users').createIndex({ email: 1 }, { unique: true });

  // Create index for active users
  await db.collection('users').createIndex({ is_active: 1 });

  console.log('✓ Created users collection');
}

export async function down(db: Db): Promise<void> {
  await db.collection('users').drop();
  console.log('✓ Dropped users collection');
}
