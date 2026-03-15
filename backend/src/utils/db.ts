import { MongoClient, Db } from 'mongodb';
import dotenv from 'dotenv';
import logger from './logger.js';

dotenv.config();

let db: Db;
let client: MongoClient;

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin';

/**
 * Connect to MongoDB
 */
export async function connectDB(): Promise<Db> {
  if (db) {
    return db;
  }

  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();

    const mongoDb = process.env.MONGODB_DATABASE || 'workflow_db';
    db = client.db(mongoDb);

    logger.info(`Connected to MongoDB: ${mongoDb}`);

    // Create indexes
    await createIndexes();

    return db;
  } catch (error) {
    logger.error('Failed to connect to MongoDB', error);
    throw error;
  }
}

/**
 * Create database indexes for performance
 */
async function createIndexes() {
  try {
    // Workflows indexes
    await db.collection('workflows').createIndex({ created_at: -1 });
    await db.collection('workflows').createIndex({ is_active: 1 });
    await db.collection('workflows').createIndex({ name: 'text' });

    // Steps indexes
    await db.collection('steps').createIndex({ workflow_id: 1 });
    await db.collection('steps').createIndex({ workflow_id: 1, step_order: 1 });
    await db.collection('steps').createIndex({ step_type: 1 });

    // Rules indexes
    await db.collection('rules').createIndex({ step_id: 1 });
    await db.collection('rules').createIndex({ step_id: 1, priority: 1 });
    await db.collection('rules').createIndex({ next_step_id: 1 });

    // Executions indexes
    await db.collection('executions').createIndex({ workflow_id: 1 });
    await db.collection('executions').createIndex({ status: 1 });
    await db.collection('executions').createIndex({ workflow_id: 1, status: 1 });
    await db.collection('executions').createIndex({ triggered_by: 1 });
    await db.collection('executions').createIndex({ created_at: -1 });

    // Users indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ is_active: 1 });

    logger.info('Database indexes created successfully');
  } catch (error) {
    logger.warn('Index creation warning (may already exist)', error);
  }
}

/**
 * Get database instance
 */
export function getDB(): Db {
  if (!db) {
    throw new Error('Database not connected. Call connectDB() first.');
  }
  return db;
}

/**
 * Disconnect from MongoDB
 */
export async function disconnectDB(): Promise<void> {
  if (client) {
    await client.close();
    logger.info('Disconnected from MongoDB');
  }
}

export default { connectDB, getDB, disconnectDB };
