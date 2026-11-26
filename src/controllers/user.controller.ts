import type { NextFunction, Request, Response } from 'express';

import { prisma } from '../lib/prisma';

export const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.userId) return res.status(401).json({ error: 'Missing bearer token' });
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName });
  } catch (err) {
    next(err);
  }
};
