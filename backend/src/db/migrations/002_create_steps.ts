import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema
    .createTable('steps', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('workflow_id').notNullable();
      table.string('name', 255).notNullable();
      table.enum('step_type', ['task', 'approval', 'notification']).notNullable();
      table.integer('step_order').notNullable();
      table.jsonb('metadata').notNullable().defaultTo('{}');
      table.timestamps(true, true);

      table.foreign('workflow_id').references('workflows.id').onDelete('CASCADE');
      table.unique(['workflow_id', 'step_order']);
    });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('steps');
}
