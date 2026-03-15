import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('executions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('workflow_id').notNullable();
    table.integer('workflow_version').notNullable();
    table.enum('status', ['pending', 'in_progress', 'completed', 'failed', 'canceled']).defaultTo('pending');
    table.jsonb('data').notNullable().defaultTo('{}');
    table.jsonb('logs').notNullable().defaultTo('[]');
    table.uuid('current_step_id');
    table.integer('retries').defaultTo(0);
    table.integer('max_iterations').defaultTo(50);
    table.integer('iteration_count').defaultTo(0);
    table.uuid('triggered_by');
    table.timestamp('started_at');
    table.timestamp('ended_at');
    table.timestamps(true, true);

    table.foreign('workflow_id').references('workflows.id');
    table.foreign('current_step_id').references('steps.id');

    table.index('workflow_id');
    table.index('status');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('executions');
}
