import { defineConfig } from 'drizzle-kit';
import { config as envConfig } from './src/config/env';

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: envConfig.database.url,
  },
  verbose: false,
  strict: false,
  // Use single connection for migrations
  schemaFilter: undefined,
});

