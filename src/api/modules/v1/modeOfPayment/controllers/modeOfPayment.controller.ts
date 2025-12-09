import { Request, Response } from 'express';
import { modeOfPaymentService } from '../services/modeOfPayment.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateModeOfPaymentDto, UpdateModeOfPaymentDto, GetModeOfPaymentsQuery } from '../types/modeOfPayment.types';

export class ModeOfPaymentController {
  async getAllModeOfPayments(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetModeOfPaymentsQuery = {
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      type: rawQuery.type && rawQuery.type !== '' ? rawQuery.type : undefined,
      enabled: rawQuery.enabled !== undefined && rawQuery.enabled !== ''
        ? (typeof rawQuery.enabled === 'string' ? rawQuery.enabled === 'true' : rawQuery.enabled)
        : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await modeOfPaymentService.getAllModeOfPayments(query);
    ResponseHandler.success(res, result.data, 'Modes of payment retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getModeOfPaymentById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const modeOfPayment = await modeOfPaymentService.getModeOfPaymentById(id);
    ResponseHandler.success(res, modeOfPayment, 'Mode of payment retrieved successfully');
  }

  async createModeOfPayment(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateModeOfPaymentDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const modeOfPayment = await modeOfPaymentService.createModeOfPayment(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, modeOfPayment, 'Mode of payment created successfully');
  }

  async updateModeOfPayment(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateModeOfPaymentDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const modeOfPayment = await modeOfPaymentService.updateModeOfPayment(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, modeOfPayment, 'Mode of payment updated successfully');
  }

  async deleteModeOfPayment(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await modeOfPaymentService.deleteModeOfPayment(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Mode of payment deleted successfully');
  }
}

export const modeOfPaymentController = new ModeOfPaymentController();

