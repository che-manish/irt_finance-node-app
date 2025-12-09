/**
 * Script to kill idle database connections
 * Usage: tsx scripts/kill-idle-connections.ts
 * 
 * WARNING: This will terminate idle connections. Use with caution!
 */

import postgres from 'postgres';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 
  `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'finance_db'}`;

const force = process.argv.includes('--force');

async function killIdleConnections() {
  const sql = postgres(connectionString, {
    max: 1,
    idle_timeout: 5,
    connect_timeout: 10,
  });

  try {
    console.log('🔍 Finding idle connections...\n');
    
    const idleConnections = await sql`
      SELECT 
        pid,
        usename,
        application_name,
        state,
        state_change,
        now() - state_change as idle_duration
      FROM pg_stat_activity 
      WHERE datname = current_database() 
        AND state = 'idle'
        AND pid != pg_backend_pid()
      ORDER BY state_change;
    `;

    if (idleConnections.length === 0) {
      console.log('✅ No idle connections found');
      return;
    }

    console.log(`⚠️  Found ${idleConnections.length} idle connections:\n`);
    console.table(idleConnections);

    if (!force) {
      console.log('\n⚠️  This will terminate the above connections.');
      console.log('   Run with --force flag to proceed: npm run db:kill-idle -- --force');
      return;
    }

    console.log('\n🔄 Terminating idle connections...\n');

    let killed = 0;
    for (const conn of idleConnections) {
      try {
        await sql`SELECT pg_terminate_backend(${conn.pid})`;
        console.log(`✅ Terminated connection PID: ${conn.pid} (${conn.application_name || 'unknown'})`);
        killed++;
      } catch (error: any) {
        console.error(`❌ Failed to terminate PID ${conn.pid}:`, error.message);
      }
    }

    console.log(`\n✅ Successfully terminated ${killed} idle connections`);
    console.log('💡 You can now try running: npm run db:push');

  } catch (error: any) {
    console.error('❌ Error:', error.message);
    if (error.code === '53300') {
      console.error('\n💡 Database is at connection limit!');
      console.error('   Please wait a few minutes for connections to timeout, or contact your DBA.');
    }
    process.exit(1);
  } finally {
    await sql.end();
  }
}

killIdleConnections();

