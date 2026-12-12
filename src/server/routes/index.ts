import { Router, Request, Response } from 'express';
import { microworkersRouter } from './microworkersRoutes';
import { adminRouter } from './adminRoutes';
import { fapshiRouter } from './fapshiRoutes';

export const apiRouter = Router();

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    app: 'Bear Money API',
    time: Date.now(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    services: {
      microworkers: 'active',
      firebaseAdmin: 'active',
      fapshi: 'active',
    },
  });
});

apiRouter.use('/microworkers', microworkersRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/fapshi', fapshiRouter);

