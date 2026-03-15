import { MongoClient, Db } from 'mongodb';
import path from 'path';
import { fileURLToPath } from 'url';
import { readdirSync } from 'fs';
import logger from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface MigrationFile {
  name: string;
  up: (db: Db) => Promise<void>;
  down: (db: Db) => Promise<void>;
}

interface MigrationRecord {
  _id?: string;
  name: string;
  applied_at: Date;
}

/**
 * MongoDB Migration Runner
 * Manages migration execution and history
 */
export class MongoMigrationRunner {
  private client: MongoClient;
  private db: Db | null = null;
  private migrationsPath: string;

  constructor(connectionString: string, dbName: string) {
    this.client = new MongoClient(connectionString);
    this.migrationsPath = path.join(__dirname, '..', 'migrations-mongo');
  }

  async connect(): Promise<void> {
    try {
      await this.client.connect();
      const dbName = this.client.db().getName() || 'workflow_db';
      this.db = this.client.db(dbName);
      logger.info('Connected to MongoDB');
    } catch (error) {
      logger.error('Failed to connect to MongoDB', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      logger.info('Disconnected from MongoDB');
    }
  }

  private async ensureMigrationsCollection(): Promise<void> {
    if (!this.db) throw new Error('Database not connected');

    const collections = await this.db.listCollections().toArray();
    const exists = collections.some(col => col.name === '_migrations');

    if (!exists) {
      await this.db.createCollection('_migrations');
      logger.info('Created _migrations tracking collection');
    }
  }

  private async loadMigration(filename: string): Promise<MigrationFile> {
    const migrationPath = path.join(this.migrationsPath, filename);
    const module = await import(`file://${migrationPath}`);
    return {
      name: filename,
      up: module.up,
      down: module.down
    };
  }

  private getMigrationFiles(): string[] {
    return readdirSync(this.migrationsPath)
      .filter(f => f.endsWith('.ts'))
      .sort();
  }

  async getAppliedMigrations(): Promise<MigrationRecord[]> {
    if (!this.db) throw new Error('Database not connected');
    await this.ensureMigrationsCollection();
    return await this.db.collection<MigrationRecord>('_migrations').find().toArray();
  }

  async up(): Promise<void> {
    if (!this.db) throw new Error('Database not connected');

    try {
      await this.ensureMigrationsCollection();
      const applied = await this.getAppliedMigrations();
      const appliedNames = new Set(applied.map(m => m.name));

      const files = this.getMigrationFiles();
      let migrationsRun = 0;

      for (const file of files) {
        if (appliedNames.has(file)) {
          logger.info(`Skipping migration (already applied): ${file}`);
          continue;
        }

        logger.info(`Running migration: ${file}`);
        const migration = await this.loadMigration(file);

        try {
          await migration.up(this.db);
          await this.db.collection('_migrations').insertOne({
            name: file,
            applied_at: new Date()
          });
          migrationsRun++;
          logger.info(`✓ Migration completed: ${file}`);
        } catch (error) {
          logger.error(`✗ Migration failed: ${file}`, error);
          throw error;
        }
      }

      logger.info(`Migrations completed: ${migrationsRun} new migrations applied`);
    } catch (error) {
      logger.error('Migration up failed', error);
      throw error;
    }
  }

  async down(steps: number = 1): Promise<void> {
    if (!this.db) throw new Error('Database not connected');

    try {
      await this.ensureMigrationsCollection();
      const applied = await this.getAppliedMigrations();

      if (applied.length === 0) {
        logger.info('No migrations to rollback');
        return;
      }

      // Get the last N migrations
      const toRollback = applied.slice(-steps);
      const files = this.getMigrationFiles();

      for (const record of toRollback.reverse()) {
        logger.info(`Rolling back migration: ${record.name}`);
        const migration = await this.loadMigration(record.name);

        try {
          await migration.down(this.db);
          await this.db.collection('_migrations').deleteOne({ name: record.name });
          logger.info(`✓ Rollback completed: ${record.name}`);
        } catch (error) {
          logger.error(`✗ Rollback failed: ${record.name}`, error);
          throw error;
        }
      }

      logger.info(`Rollbacks completed: ${toRollback.length} migrations rolled back`);
    } catch (error) {
      logger.error('Migration down failed', error);
      throw error;
    }
  }

  async status(): Promise<void> {
    if (!this.db) throw new Error('Database not connected');

    const applied = await this.getAppliedMigrations();
    const files = this.getMigrationFiles();
    const appliedNames = new Set(applied.map(m => m.name));

    console.log('\n=== MongoDB Migration Status ===\n');
    console.log('Applied Migrations:');
    applied.forEach(m => {
      console.log(`  ✓ ${m.name} (${m.applied_at.toISOString()})`);
    });

    const pending = files.filter(f => !appliedNames.has(f));
    if (pending.length > 0) {
      console.log('\nPending Migrations:');
      pending.forEach(f => {
        console.log(`  ⏳ ${f}`);
      });
    } else {
      console.log('\nAll migrations applied!');
    }
    console.log();
  }
}

// CLI Usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const connectionString = process.env.MONGODB_URI || 'mongodb://workflow:workflow@localhost:27017/workflow_db?authSource=admin';
  const dbName = process.env.DB_NAME || 'workflow_db';

  const runner = new MongoMigrationRunner(connectionString, dbName);
  const command = process.argv[2];

  (async () => {
    try {
      await runner.connect();

      switch (command) {
        case 'up':
          await runner.up();
          break;
        case 'down':
          const steps = parseInt(process.argv[3] || '1');
          await runner.down(steps);
          break;
        case 'status':
          await runner.status();
          break;
        default:
          console.log('Usage: ts-node migrate.ts [up|down|status] [steps]');
      }
    } finally {
      await runner.disconnect();
    }
  })();
}

export default MongoMigrationRunner;
