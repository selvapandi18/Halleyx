import knex, { Knex } from 'knex';
import config from '../../knexfile.js';

const environment = (process.env.NODE_ENV || 'development') as keyof typeof config;
const knexConfig = config[environment];

export const db: Knex = knex(knexConfig);

export default db;
