import dotenv from 'dotenv';

dotenv.config();

const parsedPort = Number(process.env.PORT ?? 4000);

export const env = {
  port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 4000,
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isDev: (process.env.NODE_ENV ?? 'development') === 'development',
} as const;
