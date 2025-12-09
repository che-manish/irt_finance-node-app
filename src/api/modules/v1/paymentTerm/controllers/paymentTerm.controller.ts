import { Request, Response } from 'express';
import { paymentTermService } from '../services/paymentTerm.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreatePaymentTermDto, UpdatePaymentTermDto, GetPaymentTermsQuery } from '../types/paymentTerm.types';

export class PaymentTermController {
  async getAllPaymentTerms(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetPaymentTermsQuery = {
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      dueDateBasedOn: rawQuery.dueDateBasedOn && rawQuery.dueDateBasedOn !== '' ? rawQuery.dueDateBasedOn : undefined,
      discountType: rawQuery.discountType && rawQuery.discountType !== '' ? rawQuery.discountType : undefined,
      modeOfPayment: rawQuery.modeOfPayment && rawQuery.modeOfPayment !== '' ? rawQuery.modeOfPayment : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await paymentTermService.getAllPaymentTerms(query);
    ResponseHandler.success(res, result.data, 'Payment terms retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getPaymentTermById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const paymentTerm = await paymentTermService.getPaymentTermById(id);
    ResponseHandler.success(res, paymentTerm, 'Payment term retrieved successfully');
  }

  async createPaymentTerm(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreatePaymentTermDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const paymentTerm = await paymentTermService.createPaymentTerm(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, paymentTerm, 'Payment term created successfully');
  }

  async updatePaymentTerm(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdatePaymentTermDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const paymentTerm = await paymentTermService.updatePaymentTerm(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, paymentTerm, 'Payment term updated successfully');
  }

  async deletePaymentTerm(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await paymentTermService.deletePaymentTerm(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Payment term deleted successfully');
  }
}

export const paymentTermController = new PaymentTermController();

