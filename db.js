const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'missoes',     // nome do banco que você criou no pgAdmin
  password: '1234',        // sua senha do PostgreSQL
  port: 5432
});

module.exports = pool;
