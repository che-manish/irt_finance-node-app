import { Request, Response } from 'express';
import { bankReconciliationService } from '../services/bankReconciliation.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateBankReconciliationDto, UpdateBankReconciliationDto, GetBankReconciliationsQuery } from '../types/bankReconciliation.types';

export class BankReconciliationController {
  async getAllBankReconciliations(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetBankReconciliationsQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      bankAccountId: rawQuery.bankAccountId && rawQuery.bankAccountId !== '' ? rawQuery.bankAccountId : undefined,
      status: rawQuery.status && rawQuery.status !== '' ? rawQuery.status : undefined,
      fromDate: rawQuery.fromDate && rawQuery.fromDate !== '' ? rawQuery.fromDate : undefined,
      toDate: rawQuery.toDate && rawQuery.toDate !== '' ? rawQuery.toDate : undefined,
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await bankReconciliationService.getAllBankReconciliations(query);
    ResponseHandler.success(res, result.data, 'Bank reconciliations retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getBankReconciliationById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const bankReconciliation = await bankReconciliationService.getBankReconciliationById(id);
    ResponseHandler.success(res, bankReconciliation, 'Bank reconciliation retrieved successfully');
  }

  async createBankReconciliation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateBankReconciliationDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const bankReconciliation = await bankReconciliationService.createBankReconciliation(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, bankReconciliation, 'Bank reconciliation created successfully');
  }

  async updateBankReconciliation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateBankReconciliationDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const bankReconciliation = await bankReconciliationService.updateBankReconciliation(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, bankReconciliation, 'Bank reconciliation updated successfully');
  }

  async deleteBankReconciliation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await bankReconciliationService.deleteBankReconciliation(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Bank reconciliation deleted successfully');
  }

  async reconcileBankReconciliation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const bankReconciliation = await bankReconciliationService.reconcileBankReconciliation(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, bankReconciliation, 'Bank reconciliation reconciled successfully');
  }
}

export const bankReconciliationController = new BankReconciliationController();


