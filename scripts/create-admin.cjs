#!/usr/bin/env node
const pg = require('pg');
const bcrypt = require('bcrypt');

function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0; const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function main() {
  const username = process.argv[2] || 'admin';
  const password = process.argv[3] || 'admin123';
  const email = process.argv[4] || 'admin@example.com';

  const connectionString = process.env.DATABASE_URL || null;
  const clientConfig = connectionString
    ? { connectionString }
    : {
        host: process.env.PGHOST || 'localhost',
        port: parseInt(process.env.PGPORT || '5432', 10),
        database: process.env.PGDATABASE || 'ourcasts',
        user: process.env.PGUSER || 'ourcasts',
        password: process.env.PGPASSWORD || 'QWasZX123!'
      };

  const client = new pg.Client(clientConfig);
  try {
    await client.connect();
    const hash = await bcrypt.hash(password, 10);

    // Inspect users.id column
    const colRes = await client.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name='users' AND column_name='id'
    `);
    if (!colRes.rows || colRes.rows.length === 0) {
      throw new Error('Could not find `users.id` column in the database');
    }

    const info = colRes.rows[0];
    let idValue = null;

    if ((info.data_type || '').toLowerCase() === 'uuid') {
      idValue = uuidv4();
      console.log('Detected uuid id column; generating uuid:', idValue);
    } else {
      // try to find a serial sequence
      const seqRes = await client.query("SELECT pg_get_serial_sequence('users','id') as seq");
      const seqName = seqRes.rows[0] && seqRes.rows[0].seq;
      if (seqName) {
        const next = await client.query('SELECT nextval($1) as next', [seqName]);
        idValue = next.rows[0].next;
        console.log('Found serial sequence', seqName, 'next id =', idValue);
      } else {
        // fallback: use max(id)+1 (handles exported tables without sequence)
        const maxRes = await client.query('SELECT MAX(id) as max FROM users');
        const maxId = maxRes.rows[0] && maxRes.rows[0].max;
        idValue = (maxId === null || maxId === undefined) ? 1 : Number(maxId) + 1;
        console.log('No sequence found; computed idValue =', idValue);
      }
    }

    let upsert;
    let params;
    if (idValue !== null && idValue !== undefined) {
      upsert = `
        INSERT INTO users (id, username, password, email, is_admin, created_at, updated_at)
        VALUES ($1,$2,$3,$4,TRUE,NOW(),NOW())
        ON CONFLICT (username) DO UPDATE SET password = EXCLUDED.password, email = EXCLUDED.email, is_admin = TRUE, updated_at = NOW()
      `;
      params = [idValue, username, hash, email];
    } else {
      upsert = `
        INSERT INTO users (username, password, email, is_admin, created_at, updated_at)
        VALUES ($1,$2,$3,TRUE,NOW(),NOW())
        ON CONFLICT (username) DO UPDATE SET password = EXCLUDED.password, email = EXCLUDED.email, is_admin = TRUE, updated_at = NOW()
      `;
      params = [username, hash, email];
    }

    await client.query(upsert, params);
    console.log(`Upserted admin user ${username} (password: ${password})`);
    await client.end();
    process.exit(0);
  } catch (err) {
    console.error('Error creating admin user:', err);
    try { await client.end(); } catch (e) {}
    process.exit(1);
  }
}

main();
