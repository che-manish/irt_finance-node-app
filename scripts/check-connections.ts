/**
 * Script to check current database connections
 * Usage: tsx scripts/check-connections.ts
 */

import postgres from 'postgres';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 
  `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'finance_db'}`;

async function checkConnections() {
  const sql = postgres(connectionString, {
    max: 1,
    idle_timeout: 5,
    connect_timeout: 10,
  });

  try {
    console.log('🔍 Checking database connections...\n');
    
    const connections = await sql`
      SELECT 
        datname,
        usename,
        application_name,
        state,
        count(*)::int as count
      FROM pg_stat_activity 
      WHERE datname = current_database()
      GROUP BY datname, usename, application_name, state
      ORDER BY count DESC;
    `;

    const total = await sql`SELECT count(*)::int as total FROM pg_stat_activity WHERE datname = current_database();`;
    
    console.log(`📊 Total connections: ${total[0].total}\n`);
    console.log('📋 Connection breakdown:');
    console.table(connections);

    // Check for idle connections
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

    if (idleConnections.length > 0) {
      console.log(`\n⚠️  Found ${idleConnections.length} idle connections:`);
      console.table(idleConnections);
      console.log('\n💡 You can terminate idle connections using:');
      console.log('   npm run db:kill-idle');
    } else {
      console.log('\n✅ No idle connections found');
    }

    // Get max connections setting
    const maxConnections = await sql`SHOW max_connections;`;
    console.log(`\n📈 Max connections allowed: ${maxConnections[0].max_connections}`);
    console.log(`📊 Current usage: ${total[0].total}/${maxConnections[0].max_connections}`);

  } catch (error: any) {
    console.error('❌ Error checking connections:', error.message);
    if (error.code === '53300') {
      console.error('\n💡 Database is at connection limit!');
      console.error('   Please wait a few minutes and try again, or close other connections.');
    }
    process.exit(1);
  } finally {
    await sql.end();
  }
}

checkConnections();

