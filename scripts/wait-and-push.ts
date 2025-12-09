/**
 * Script to wait for database connections to free up and retry migration
 * Usage: tsx scripts/wait-and-push.ts
 */

import { execSync } from 'child_process';
import postgres from 'postgres';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 
  `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'finance_db'}`;

const MAX_RETRIES = 20;
const RETRY_DELAY = 15; // seconds

async function testConnection(): Promise<boolean> {
  const sql = postgres(connectionString, {
    max: 1,
    idle_timeout: 2,
    connect_timeout: 5,
  });

  try {
    await sql`SELECT 1`;
    await sql.end();
    return true;
  } catch (error: any) {
    await sql.end();
    if (error.code === '53300') {
      return false; // Connection limit
    }
    throw error;
  }
}

async function waitAndPush() {
  console.log('⏳ Waiting for database connections to free up...\n');
  console.log(`📋 Will retry up to ${MAX_RETRIES} times with ${RETRY_DELAY} second intervals\n`);

  for (let i = 1; i <= MAX_RETRIES; i++) {
    console.log(`🔄 Attempt ${i}/${MAX_RETRIES}: Testing connection...`);
    
    try {
      const canConnect = await testConnection();
      
      if (canConnect) {
        console.log('✅ Connection successful! Running migration...\n');
        try {
          execSync('npx drizzle-kit push', { stdio: 'inherit' });
          console.log('\n✅ Migration completed successfully!');
          process.exit(0);
        } catch (error) {
          console.error('\n❌ Migration failed:', error);
          process.exit(1);
        }
      } else {
        if (i < MAX_RETRIES) {
          console.log(`❌ Connection limit reached. Waiting ${RETRY_DELAY} seconds...\n`);
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * 1000));
        } else {
          console.log('\n❌ Max retries reached. Database still at connection limit.\n');
          console.log('💡 Manual solutions:');
          console.log('   1. Go to AWS RDS Console → Your Database → Monitoring');
          console.log('   2. Check "Database Connections" metric');
          console.log('   3. Wait 5-10 minutes for idle connections to timeout');
          console.log('   4. Close any database GUI tools (pgAdmin, DBeaver, etc.)');
          console.log('   5. Stop any running applications using the database');
          console.log('   6. Try again: npm run db:push');
          process.exit(1);
        }
      }
    } catch (error: any) {
      console.error('❌ Unexpected error:', error.message);
      if (i < MAX_RETRIES) {
        console.log(`⏳ Waiting ${RETRY_DELAY} seconds before retry...\n`);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * 1000));
      } else {
        process.exit(1);
      }
    }
  }
}

waitAndPush();

