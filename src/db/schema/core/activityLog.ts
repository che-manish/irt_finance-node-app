import { pgTable, varchar, timestamp, text, jsonb } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { users } from './user';

export const activityLogs = pgTable('activity_logs', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  userId: varchar('user_id', { length: 255 }).references(() => users.id),
  userName: varchar('user_name', { length: 255 }), // User's name/email for quick reference
  action: varchar('action', { length: 100 }).notNull(), // e.g., 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'
  entityType: varchar('entity_type', { length: 100 }), // e.g., 'JournalEntry', 'Account', 'User'
  entityId: varchar('entity_id', { length: 255 }),
  description: text('description'),
  previousData: jsonb('previous_data'), // Data before the change
  currentData: jsonb('current_data'), // Data after the change
  changedFields: jsonb('changed_fields'), // Array of field names that changed
  metadata: jsonb('metadata'), // Additional data as JSON
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type ActivityLog = typeof activityLogs.$inferSelect;
export type NewActivityLog = typeof activityLogs.$inferInsert;

