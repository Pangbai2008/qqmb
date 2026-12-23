import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok, created } from '../../utils/response';
import {
  createReportSchema,
  listReportsQuerySchema,
  muteReportSchema,
  banReportSchema,
} from './report.schema';
import * as reportService from './report.service';

export const createReport = catchAsync(async (req: Request, res: Response) => {
  const input = createReportSchema.parse(req.body);
  const report = await reportService.createReport(input, req.user!.id);
  created(res, report, '举报成功，我们会尽快处理');
});

export const listMyReports = catchAsync(async (req: Request, res: Response) => {
  const reports = await reportService.listMyReports(req.user!.id);
  ok(res, reports);
});

// ===== 管理员：举报处理 =====

export const adminListReports = catchAsync(async (req: Request, res: Response) => {
  const { status } = listReportsQuerySchema.parse(req.query);
  const reports = await reportService.adminListReports(status);
  ok(res, reports);
});

export const adminPendingCount = catchAsync(async (_req: Request, res: Response) => {
  const count = await reportService.adminPendingCount();
  ok(res, { count });
});

export const adminConfirmReport = catchAsync(async (req: Request, res: Response) => {
  const result = await reportService.adminConfirmReport(req.params.id);
  ok(res, undefined, result.message);
});

export const adminRestoreReport = catchAsync(async (req: Request, res: Response) => {
  const result = await reportService.adminRestoreReport(req.params.id);
  ok(res, undefined, result.message);
});

export const adminMuteUser = catchAsync(async (req: Request, res: Response) => {
  const input = muteReportSchema.parse(req.body ?? {});
  const result = await reportService.adminMuteUser(req.params.id, input);
  ok(res, undefined, result.message);
});

export const adminBanUser = catchAsync(async (req: Request, res: Response) => {
  const input = banReportSchema.parse(req.body ?? {});
  const result = await reportService.adminBanUser(req.params.id, input);
  ok(res, undefined, result.message);
});

export const adminRevokeReport = catchAsync(async (req: Request, res: Response) => {
  const result = await reportService.adminRevokeReport(req.params.id);
  ok(res, undefined, result.message);
});
