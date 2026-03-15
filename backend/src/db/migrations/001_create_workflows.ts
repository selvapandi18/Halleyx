import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('workflows', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name', 255).notNullable();
    table.text('description');
    table.integer('version').defaultTo(1);
    table.boolean('is_active').defaultTo(true);
    table.jsonb('input_schema').notNullable().defaultTo('{}');
    table.uuid('start_step_id');
    table.uuid('created_by');
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('workflows');
}
