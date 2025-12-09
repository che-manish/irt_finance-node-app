import { Request, Response } from 'express';
import { accountClosingBalanceService } from '../services/accountClosingBalance.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import {
  CreateAccountClosingBalanceDto,
  UpdateAccountClosingBalanceDto,
  GetAccountClosingBalancesQuery,
} from '../types/accountClosingBalance.types';

export class AccountClosingBalanceController {
  async getAllAccountClosingBalances(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetAccountClosingBalancesQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      accountId: rawQuery.accountId && rawQuery.accountId !== '' ? rawQuery.accountId : undefined,
      costCenterId: rawQuery.costCenterId && rawQuery.costCenterId !== '' ? rawQuery.costCenterId : undefined,
      financeBookId: rawQuery.financeBookId && rawQuery.financeBookId !== '' ? rawQuery.financeBookId : undefined,
      periodClosingVoucher: rawQuery.periodClosingVoucher && rawQuery.periodClosingVoucher !== '' ? rawQuery.periodClosingVoucher : undefined,
      fromDate: rawQuery.fromDate && rawQuery.fromDate !== '' ? rawQuery.fromDate : undefined,
      toDate: rawQuery.toDate && rawQuery.toDate !== '' ? rawQuery.toDate : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await accountClosingBalanceService.getAllAccountClosingBalances(query);
    ResponseHandler.success(res, result.data, 'Account closing balances retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getAccountClosingBalanceById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const closingBalance = await accountClosingBalanceService.getAccountClosingBalanceById(id);
    ResponseHandler.success(res, closingBalance, 'Account closing balance retrieved successfully');
  }

  async createAccountClosingBalance(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateAccountClosingBalanceDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const closingBalance = await accountClosingBalanceService.createAccountClosingBalance(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, closingBalance, 'Account closing balance created successfully');
  }

  async updateAccountClosingBalance(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateAccountClosingBalanceDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const closingBalance = await accountClosingBalanceService.updateAccountClosingBalance(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, closingBalance, 'Account closing balance updated successfully');
  }

  async deleteAccountClosingBalance(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await accountClosingBalanceService.deleteAccountClosingBalance(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Account closing balance deleted successfully');
  }
}

export const accountClosingBalanceController = new AccountClosingBalanceController();

