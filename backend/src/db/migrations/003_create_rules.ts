import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('rules', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('step_id').notNullable();
    table.string('condition', 1000).notNullable();
    table.uuid('next_step_id');
    table.integer('priority').notNullable().defaultTo(100);
    table.timestamps(true, true);

    table.foreign('step_id').references('steps.id').onDelete('CASCADE');
    table.foreign('next_step_id').references('steps.id').onDelete('SET NULL');
    table.unique(['step_id', 'condition']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('rules');
}
