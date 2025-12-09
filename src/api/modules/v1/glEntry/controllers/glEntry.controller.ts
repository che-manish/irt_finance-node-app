import { Request, Response } from 'express';
import { glEntryService } from '../services/glEntry.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateGLEntryDto, UpdateGLEntryDto, GetGLEntriesQuery } from '../types/glEntry.types';

export class GLEntryController {
  async getAllGLEntries(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetGLEntriesQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      accountId: rawQuery.accountId && rawQuery.accountId !== '' ? rawQuery.accountId : undefined,
      voucherType: rawQuery.voucherType && rawQuery.voucherType !== '' ? rawQuery.voucherType : undefined,
      voucherNo: rawQuery.voucherNo && rawQuery.voucherNo !== '' ? rawQuery.voucherNo : undefined,
      fromDate: rawQuery.fromDate && rawQuery.fromDate !== '' ? rawQuery.fromDate : undefined,
      toDate: rawQuery.toDate && rawQuery.toDate !== '' ? rawQuery.toDate : undefined,
      isCancelled: rawQuery.isCancelled !== undefined && rawQuery.isCancelled !== ''
        ? (typeof rawQuery.isCancelled === 'string' ? rawQuery.isCancelled === 'true' : rawQuery.isCancelled)
        : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await glEntryService.getAllGLEntries(query);
    ResponseHandler.success(res, result.data, 'GL entries retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getGLEntryById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const glEntry = await glEntryService.getGLEntryById(id);
    ResponseHandler.success(res, glEntry, 'GL entry retrieved successfully');
  }

  async createGLEntry(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateGLEntryDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const glEntry = await glEntryService.createGLEntry(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, glEntry, 'GL entry created successfully');
  }

  async updateGLEntry(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateGLEntryDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const glEntry = await glEntryService.updateGLEntry(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, glEntry, 'GL entry updated successfully');
  }

  async deleteGLEntry(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await glEntryService.deleteGLEntry(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'GL entry deleted successfully');
  }

  async cancelGLEntries(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { voucherType, voucherNo } = req.body;
    if (!voucherType || !voucherNo) {
      ResponseHandler.badRequest(res, 'Voucher Type and Voucher No are required');
      return;
    }

    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await glEntryService.cancelGLEntries(voucherType, voucherNo, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'GL entries cancelled successfully');
  }
}

export const glEntryController = new GLEntryController();

