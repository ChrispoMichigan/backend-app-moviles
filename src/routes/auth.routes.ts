import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { callback, getAuthorizeUrl, getProviders } from '../controllers/auth.controller';

// Evita fuerza bruta sobre el intercambio de code por token.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

export const authRouter = Router();
authRouter.get('/providers', getProviders);
authRouter.get('/:provider/start', authLimiter, getAuthorizeUrl);
authRouter.post('/:provider/callback', authLimiter, callback);
