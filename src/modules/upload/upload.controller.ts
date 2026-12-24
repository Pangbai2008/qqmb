import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { catchAsync } from '../../utils/error';
import { ok, created } from '../../utils/response';

const uploadDir = path.join(process.cwd(), 'uploads');
// fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

export const uploadAudio = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) return ok(res, null);
  const url = `/uploads/${req.file.filename}`;
  created(res, { url, originalName: req.file.originalname });
});

export const uploadCover = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) return ok(res, null);
  const url = `/uploads/${req.file.filename}`;
  created(res, { url, originalName: req.file.originalname });
});

export const uploadAvatar = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) return ok(res, null);
  const url = `/uploads/${req.file.filename}`;
  created(res, { url, originalName: req.file.originalname });
});

export const uploadReportImage = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) return ok(res, null);
  const url = `/uploads/${req.file.filename}`;
  created(res, { url, originalName: req.file.originalname });
});

export const uploadAudioRoute = { middleware: upload.single('audio'), handler: uploadAudio };
export const uploadCoverRoute = { middleware: upload.single('cover'), handler: uploadCover };
export const uploadAvatarRoute = { middleware: upload.single('avatar'), handler: uploadAvatar };
export const uploadReportImageRoute = { middleware: upload.single('image'), handler: uploadReportImage };
