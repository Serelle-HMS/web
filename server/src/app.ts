import cookieParser from 'cookie-parser';
import express from 'express';
import { AppError } from './lib/errors.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { authRouter } from './modules/p1-auth/routes.js';
import { locationsRouter, profileRouter } from './modules/p2-profile/routes.js';

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/me/profile', profileRouter);
app.use('/api/locations', locationsRouter);

app.use('/api', (_req, _res, next) => {
  next(new AppError('NOT_FOUND'));
});

app.use(errorHandler);

export default app;
