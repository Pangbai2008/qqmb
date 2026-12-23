import { Express } from 'express';
import { uploadAudioRoute, uploadAvatarRoute, uploadCoverRoute, uploadReportImageRoute } from './upload.controller';
import uploadRouter from './upload.routes';

export function registerUploadModule(app: Express) {
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      next();
    },
    uploadRouter
  );
  app.post('/api/uploads/audio', uploadAudioRoute.middleware, uploadAudioRoute.handler);
  app.post('/api/uploads/cover', uploadCoverRoute.middleware, uploadCoverRoute.handler);
  app.post('/api/uploads/avatar', uploadAvatarRoute.middleware, uploadAvatarRoute.handler);
  app.post('/api/uploads/report-image', uploadReportImageRoute.middleware, uploadReportImageRoute.handler);
}
