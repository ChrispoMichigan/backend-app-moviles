import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

// Cubre el puerto real de dev del frontend (vite/ionic serve -> 8100) y el origen
// interno que Capacitor pone en la webview (Android: https://localhost, iOS: capacitor://localhost).
const DEFAULT_ORIGINS = ['http://localhost:8100', 'https://localhost', 'capacitor://localhost'];

const dbUrl = new URL(required('DATABASE_URL'));

export const env = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins:
    process.env.CORS_ORIGINS?.split(',')
      .map((s) => s.trim())
      .filter(Boolean) ?? DEFAULT_ORIGINS,
  database: {
    host: dbUrl.hostname,
    port: Number(dbUrl.port) || 3306,
    user: decodeURIComponent(dbUrl.username),
    password: decodeURIComponent(dbUrl.password),
    database: dbUrl.pathname.replace(/^\//, ''),
  },
};
