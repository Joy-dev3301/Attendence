// Seeds the database with:
//   1. Real Bangladesh Division -> District -> Upazila -> Union data
//   2. A default Emergency Directory (999, Ambulance, Police, Fire)
//   3. A default Admin account (change the password after first login)
//
// Usage: node src/database/seed.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const pool = require('../config/db');

const geo = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'geo_seed_data.json'), 'utf8')
);

// Inserts rows in batches so 4500+ unions don't mean 4500+ round trips.
async function batchInsert(table, columns, rows, batchSize = 500) {
  if (rows.length === 0) return;
  const placeholders = `(${columns.map(() => '?').join(',')})`;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    const sql = `INSERT IGNORE INTO ${table} (${columns.join(',')}) VALUES ${batch
      .map(() => placeholders)
      .join(',')}`;
    const values = batch.flat();
    await pool.query(sql, values);
  }
  console.log(`  -> ${table}: ${rows.length} rows`);
}

async function seedLocations() {
  console.log('Seeding location hierarchy...');
  await batchInsert(
    'divisions',
    ['id', 'name', 'bn_name'],
    geo.divisions.map((d) => [d.id, d.name, d.bn_name])
  );
  await batchInsert(
    'districts',
    ['id', 'division_id', 'name', 'bn_name', 'latitude', 'longitude'],
    geo.districts.map((d) => [d.id, d.division_id, d.name, d.bn_name, d.lat, d.lon])
  );
  await batchInsert(
    'upazilas',
    ['id', 'district_id', 'name', 'bn_name'],
    geo.upazilas.map((u) => [u.id, u.district_id, u.name, u.bn_name])
  );
  await batchInsert(
    'unions',
    ['id', 'upazila_id', 'name', 'bn_name'],
    geo.unions.map((u) => [u.id, u.upazila_id, u.name, u.bn_name])
  );
}

async function seedDirectory() {
  console.log('Seeding emergency directory...');
  const rows = [
    ['ambulance', 'National Ambulance Service', '199', null, '24/7 national service'],
    ['police', 'Police Emergency', '999', null, 'National emergency'],
    ['fire', 'Fire Service & Civil Defence', '999', null, 'National emergency'],
    ['other', 'National Emergency Service', '999', null, 'Police / Fire / Ambulance']
  ];
  await batchInsert(
    'emergency_directory',
    ['service_type', 'name', 'phone', 'district_id', 'address'],
    rows
  );
}

async function seedAdmin() {
  console.log('Seeding default admin account...');
  const defaultPassword = 'Admin@123'; // change this after first login
  const hash = await bcrypt.hash(defaultPassword, 10);
  await pool.query(
    `INSERT IGNORE INTO users (id, name, email, password_hash, role, status)
     VALUES (1, 'System Admin', 'admin@civicshield.local', ?, 'admin', 'active')`,
    [hash]
  );
  console.log(`  -> admin login: admin@civicshield.local / ${defaultPassword} (change this!)`);
}

async function seed() {
  await seedLocations();
  await seedDirectory();
  await seedAdmin();
  console.log('Seeding complete.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
