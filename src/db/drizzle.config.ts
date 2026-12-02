import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = (process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL || '').trim();
const sqlHost = process.env.SQL_HOST;
const sqlDbName = process.env.SQL_DB_NAME;
const user = process.env.SQL_ADMIN_USER || process.env.SQL_USER;
const password = process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD;

if (!databaseUrl && (!sqlHost || !sqlDbName || !user || !password)) {
  throw new Error(
    'Either DATABASE_URL (from Neon Console) or SQL_HOST, SQL_DB_NAME, SQL_ADMIN_USER, and SQL_ADMIN_PASSWORD must be set.'
  );
}

function getDbCredentials() {
  if (databaseUrl) {
    const parsed = new URL(databaseUrl);
    const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    const useSsl =
      process.env.DB_SSL === 'true' ||
      (sslMode !== 'disable' && !isLocal);

    return {
      host: parsed.hostname,
      port: Number(parsed.port || 5432),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ''),
      ssl: useSsl ? ('require' as const) : false,
    };
  }

  return {
    host: sqlHost!,
    port: Number(process.env.SQL_PORT || 5432),
    user: user!,
    password: password!,
    database: sqlDbName!,
    ssl: process.env.DB_SSL === 'true' ? ('require' as const) : false,
  };
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: getDbCredentials(),
  verbose: true,
});
