import { pgTable, varchar, timestamp, text, integer, jsonb } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { users } from './user';

export const apiLogs = pgTable('api_logs', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  userId: varchar('user_id', { length: 255 }).references(() => users.id),
  method: varchar('method', { length: 10 }).notNull(), // GET, POST, PUT, DELETE, etc.
  path: varchar('path', { length: 500 }).notNull(),
  statusCode: integer('status_code').notNull(),
  responseTime: integer('response_time'), // in milliseconds
  requestBody: jsonb('request_body'),
  responseBody: jsonb('response_body'),
  queryParams: jsonb('query_params'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  error: text('error'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type ApiLog = typeof apiLogs.$inferSelect;
export type NewApiLog = typeof apiLogs.$inferInsert;

