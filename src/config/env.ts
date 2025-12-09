import dotenv from 'dotenv';
import Joi from 'joi';

dotenv.config();

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3000),
  DATABASE_URL: Joi.string().optional(),
  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().default(5432),
  DB_USER: Joi.string().default('postgres'),
  DB_PASSWORD: Joi.string().default('postgres'),
  DB_NAME: Joi.string().default('finance_db'),
  API_VERSION: Joi.string().default('v1'),
  API_PREFIX: Joi.string().default('/api'),
  JWT_SECRET: Joi.string().optional(),
  JWT_EXPIRES_IN: Joi.string().default('7d'),
  CORS_ORIGIN: Joi.string().default('http://localhost:3000'),
}).unknown();

const { error, value } = envSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

// Construct DATABASE_URL if not provided
const databaseUrl = value.DATABASE_URL || 
  `postgresql://${value.DB_USER}:${value.DB_PASSWORD}@${value.DB_HOST}:${value.DB_PORT}/${value.DB_NAME}`;

export const config = {
  env: value.NODE_ENV,
  port: value.PORT,
  database: {
    url: databaseUrl,
    host: value.DB_HOST,
    port: value.DB_PORT,
    user: value.DB_USER,
    password: value.DB_PASSWORD,
    name: value.DB_NAME,
  },
  api: {
    version: value.API_VERSION,
    prefix: value.API_PREFIX,
  },
  jwt: {
    secret: value.JWT_SECRET || 'default-secret-change-in-production',
    expiresIn: value.JWT_EXPIRES_IN,
  },
  cors: {
    origin: value.CORS_ORIGIN,
  },
};

