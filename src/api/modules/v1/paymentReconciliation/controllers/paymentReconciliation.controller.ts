import { Request, Response } from 'express';
import { paymentReconciliationService } from '../services/paymentReconciliation.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreatePaymentReconciliationDto, UpdatePaymentReconciliationDto, GetPaymentReconciliationsQuery } from '../types/paymentReconciliation.types';

export class PaymentReconciliationController {
  async getAllPaymentReconciliations(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetPaymentReconciliationsQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      partyType: rawQuery.partyType && rawQuery.partyType !== '' ? rawQuery.partyType : undefined,
      party: rawQuery.party && rawQuery.party !== '' ? rawQuery.party : undefined,
      receivablePayableAccountId: rawQuery.receivablePayableAccountId && rawQuery.receivablePayableAccountId !== '' ? rawQuery.receivablePayableAccountId : undefined,
      status: rawQuery.status && rawQuery.status !== '' ? rawQuery.status : undefined,
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await paymentReconciliationService.getAllPaymentReconciliations(query);
    ResponseHandler.success(res, result.data, 'Payment reconciliations retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getPaymentReconciliationById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const paymentReconciliation = await paymentReconciliationService.getPaymentReconciliationById(id);
    ResponseHandler.success(res, paymentReconciliation, 'Payment reconciliation retrieved successfully');
  }

  async createPaymentReconciliation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreatePaymentReconciliationDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const paymentReconciliation = await paymentReconciliationService.createPaymentReconciliation(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, paymentReconciliation, 'Payment reconciliation created successfully');
  }

  async updatePaymentReconciliation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdatePaymentReconciliationDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const paymentReconciliation = await paymentReconciliationService.updatePaymentReconciliation(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, paymentReconciliation, 'Payment reconciliation updated successfully');
  }

  async deletePaymentReconciliation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await paymentReconciliationService.deletePaymentReconciliation(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Payment reconciliation deleted successfully');
  }

  async reconcilePaymentReconciliation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const paymentReconciliation = await paymentReconciliationService.reconcilePaymentReconciliation(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, paymentReconciliation, 'Payment reconciliation reconciled successfully');
  }
}

export const paymentReconciliationController = new PaymentReconciliationController();

