import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from './config/env';
import { errorHandler, notFound } from './middlewares/errorHandler';
import { authRouter } from './routes/auth.routes';
import { userRouter } from './routes/user.routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins, credentials: false })); // credentials false: Bearer JWT, no cookies
  app.use(morgan('dev'));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/auth', authRouter);
  app.use('/api/users', userRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
