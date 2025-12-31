import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcrypt';

const { Pool } = pg;

async function main() {
  const [,, usernameArg, passwordArg] = process.argv;
  const username = usernameArg || 'admin';
  const newPassword = passwordArg || 'fishing123!';

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL must be set');
  }

  const isLocalConnection = /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(connectionString);
  const sslOptions: false | { rejectUnauthorized: boolean } = isLocalConnection
    ? false
    : { rejectUnauthorized: false };

  const pool = new Pool({ connectionString, ssl: sslOptions });

  try {
    console.log(`Setting password for user '${username}'...`);
    const hash = await bcrypt.hash(newPassword, 10);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Try update first
      const updateResult = await client.query(
        `UPDATE users SET password = $1, is_admin = TRUE, role = 'admin' WHERE username = $2`,
        [hash, username]
      );

      if (updateResult.rowCount === 0) {
        // Create admin user if it does not exist
        const email = `${username}@ourcasts.local`;
        await client.query(
          `INSERT INTO users (username, password, email, is_admin, role, email_verified, created_at)
           VALUES ($1, $2, $3, TRUE, 'admin', TRUE, NOW())`,
          [username, hash, email]
        );
        console.log(`Created new admin user '${username}' with password '${newPassword}'.`);
      } else {
        console.log(`Updated existing admin user '${username}' with new password.`);
      }

      await client.query('COMMIT');
      console.log('Password change committed successfully.');
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error updating admin password:', err);
      process.exitCode = 1;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch(err => {
  console.error('Fatal error in set-admin-password script:', err);
  process.exit(1);
});
