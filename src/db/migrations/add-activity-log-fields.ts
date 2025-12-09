import { db } from '../../config/database';
import { sql } from 'drizzle-orm';

async function addActivityLogFields() {
  try {
    console.log('Adding new fields to activity_logs table...');
    
    // Add userName column
    await db.execute(sql`
      ALTER TABLE activity_logs 
      ADD COLUMN IF NOT EXISTS user_name varchar(255);
    `);
    
    // Add previousData column
    await db.execute(sql`
      ALTER TABLE activity_logs 
      ADD COLUMN IF NOT EXISTS previous_data jsonb;
    `);
    
    // Add currentData column
    await db.execute(sql`
      ALTER TABLE activity_logs 
      ADD COLUMN IF NOT EXISTS current_data jsonb;
    `);
    
    // Add changedFields column
    await db.execute(sql`
      ALTER TABLE activity_logs 
      ADD COLUMN IF NOT EXISTS changed_fields jsonb;
    `);
    
    console.log('✅ Successfully added new fields to activity_logs table');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error adding columns:', error);
    process.exit(1);
  }
}

addActivityLogFields();

