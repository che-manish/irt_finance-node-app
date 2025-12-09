import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { config } from './env';
import * as schema from '../db/schema';

const connectionString = config.database.url;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const client = postgres(connectionString, {
  max: 2, // Reduced to 2 connections to avoid RDS connection limit issues
  idle_timeout: 10, // Reduced idle timeout
  connect_timeout: 30,
  connection: {
    application_name: 'node-finance',
  },
  onnotice: () => {}, // Suppress PostgreSQL notices
  // Close connections properly
  transform: {
    undefined: null,
  },
});

export const db = drizzle(client, { schema });

export type Database = typeof db;

