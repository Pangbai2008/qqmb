import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { catchAsync, AppError } from '../../utils/error';
import { ok, created } from '../../utils/response';
import { supabase, storageBucket } from '../../lib/supabase';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

/**
 * 将文件上传到 Supabase Storage，返回完整公开 URL。
 * folder 形如 audio / cover / avatar / report-image，用于分目录管理。
 */
async function uploadToStorage(file: Express.Multer.File, folder: string) {
  const ext = path.extname(file.originalname);
  const objectPath = `${folder}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;

  const { error } = await supabase.storage
    .from(storageBucket)
    .upload(objectPath, file.buffer, { contentType: file.mimetype, upsert: false });

  if (error) throw new AppError('文件上传失败', 500);

  const { data } = supabase.storage.from(storageBucket).getPublicUrl(objectPath);
  return data.publicUrl;
}

export const uploadAudio = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) return ok(res, null);
  const url = await uploadToStorage(req.file, 'audio');
  created(res, { url, originalName: req.file.originalname });
});

export const uploadCover = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) return ok(res, null);
  const url = await uploadToStorage(req.file, 'cover');
  created(res, { url, originalName: req.file.originalname });
});

export const uploadAvatar = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) return ok(res, null);
  const url = await uploadToStorage(req.file, 'avatar');
  created(res, { url, originalName: req.file.originalname });
});

export const uploadReportImage = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) return ok(res, null);
  const url = await uploadToStorage(req.file, 'report-image');
  created(res, { url, originalName: req.file.originalname });
});

export const uploadAudioRoute = { middleware: upload.single('audio'), handler: uploadAudio };
export const uploadCoverRoute = { middleware: upload.single('cover'), handler: uploadCover };
export const uploadAvatarRoute = { middleware: upload.single('avatar'), handler: uploadAvatar };
export const uploadReportImageRoute = { middleware: upload.single('image'), handler: uploadReportImage };
