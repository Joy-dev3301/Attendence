// Versioned migration runner.
// Applies every .sql file in migrations/ (in filename order) that has not
// already been recorded in the schema_migrations table.
// Usage: node src/database/migrate.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true
  });

  // Make sure the database exists and is selected for THIS connection before
  // running anything - important when migration 001 (which creates the DB)
  // has already been applied previously and gets skipped this run.
  await connection.query('CREATE DATABASE IF NOT EXISTS emergency_reporting CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  await connection.query('USE emergency_reporting');
  await connection.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    const [rows] = await connection.query(
      'SELECT 1 FROM schema_migrations WHERE name = ?',
      [file]
    );

    if (rows.length > 0) {
      console.log(`- ${file} already applied, skipping`);
      continue;
    }

    console.log(`Running ${file} ...`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await connection.query(sql);
    await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
    console.log(`  -> applied and recorded`);
  }

  console.log('All migrations up to date.');
  await connection.end();
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
