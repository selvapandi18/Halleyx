require('dotenv').config();

module.exports = {
  JWT_SECRET: process.env.JWT_SECRET || 'supersecretkey',
  MAX_LOOP_ITERATIONS: parseInt(process.env.MAX_LOOP_ITERATIONS) || 10
};