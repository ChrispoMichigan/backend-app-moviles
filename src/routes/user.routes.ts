import { Router } from 'express';

import { getMe } from '../controllers/user.controller';
import { requireAuth } from '../middlewares/requireAuth';

export const userRouter = Router();
userRouter.get('/me', requireAuth, getMe);
