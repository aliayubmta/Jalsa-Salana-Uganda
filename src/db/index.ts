import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.ts';

const { Pool } = pg;

declare global {
  var _postgresPool: pg.Pool | undefined;
}

function resolveSslSetting(sslMode: string, isLocal: boolean): boolean | { rejectUnauthorized: false } {
  const dbSslEnv = (process.env.DB_SSL || '').trim().toLowerCase();
  if (dbSslEnv === 'false' || dbSslEnv === '0' || dbSslEnv === 'disable') {
    return false;
  }
  if (dbSslEnv === 'true' || dbSslEnv === '1' || dbSslEnv === 'require') {
    return { rejectUnauthorized: false };
  }
  return sslMode !== 'disable' && !isLocal ? { rejectUnauthorized: false } : false;
}

function buildPoolConfig(): pg.PoolConfig {
  const databaseUrl = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DIRECT_DATABASE_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    ''
  ).trim();

  if (databaseUrl) {
    const parsed = new URL(databaseUrl);
    const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';

    return {
      host: parsed.hostname,
      port: Number(parsed.port || 5432),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ''),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 20_000,
      ssl: resolveSslSetting(sslMode, isLocal),
    };
  }

  const pgHost = (process.env.PGHOST || process.env.PGHOST_UNPOOLED || '').trim();
  if (pgHost && process.env.PGUSER && process.env.PGDATABASE) {
    const sslMode = (process.env.PGSSLMODE || '').toLowerCase();
    const isLocal = pgHost === 'localhost' || pgHost === '127.0.0.1';
    return {
      host: pgHost,
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 20_000,
      ssl: resolveSslSetting(sslMode, isLocal),
    };
  }

  return {
    host: process.env.SQL_HOST,
    port: Number(process.env.SQL_PORT || 5432),
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    database: process.env.SQL_DB_NAME,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 20_000,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool(buildPoolConfig());

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
