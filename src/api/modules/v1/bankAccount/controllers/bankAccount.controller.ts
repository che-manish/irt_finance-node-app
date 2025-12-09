import { Request, Response } from 'express';
import { bankAccountService } from '../services/bankAccount.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateBankAccountDto, UpdateBankAccountDto, GetBankAccountsQuery } from '../types/bankAccount.types';

export class BankAccountController {
  async getAllBankAccounts(req: Request, res: Response): Promise<void> {
    const query = req.query as any;
    
    // Clean up query parameters: convert empty strings to undefined, convert string booleans to actual booleans
    const cleanedQuery: GetBankAccountsQuery = {
      companyId: query.companyId && query.companyId !== '' ? query.companyId : undefined,
      partyType: query.partyType && query.partyType !== '' ? query.partyType : undefined,
      party: query.party && query.party !== '' ? query.party : undefined,
      isCompanyAccount: query.isCompanyAccount !== undefined && query.isCompanyAccount !== '' 
        ? (typeof query.isCompanyAccount === 'string' ? query.isCompanyAccount === 'true' : query.isCompanyAccount)
        : undefined,
      isDefault: query.isDefault !== undefined && query.isDefault !== ''
        ? (typeof query.isDefault === 'string' ? query.isDefault === 'true' : query.isDefault)
        : undefined,
      isActive: query.isActive !== undefined && query.isActive !== ''
        ? (typeof query.isActive === 'string' ? query.isActive === 'true' : query.isActive)
        : undefined,
      search: query.search && query.search !== '' ? query.search : undefined,
      page: query.page ? parseInt(query.page as string, 10) : 1,
      limit: query.limit ? parseInt(query.limit as string, 10) : 10,
    };

    const result = await bankAccountService.getAllBankAccounts(cleanedQuery);
    ResponseHandler.success(res, result.data, 'Bank accounts retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getBankAccountById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const bankAccount = await bankAccountService.getBankAccountById(id);
    ResponseHandler.success(res, bankAccount, 'Bank account retrieved successfully');
  }

  async getPartyBankAccount(req: Request, res: Response): Promise<void> {
    const { partyType, party } = req.query;
    if (!partyType || !party) {
      ResponseHandler.badRequest(res, 'Party Type and Party are required');
      return;
    }
    const bankAccount = await bankAccountService.getPartyBankAccount(partyType as string, party as string);
    ResponseHandler.success(res, bankAccount, 'Party bank account retrieved successfully');
  }

  async getDefaultCompanyBankAccount(req: Request, res: Response): Promise<void> {
    const { companyId } = req.query;
    if (!companyId) {
      ResponseHandler.badRequest(res, 'Company ID is required');
      return;
    }
    const bankAccount = await bankAccountService.getDefaultCompanyBankAccount(companyId as string);
    ResponseHandler.success(res, bankAccount, 'Default company bank account retrieved successfully');
  }

  async createBankAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateBankAccountDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const bankAccount = await bankAccountService.createBankAccount(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, bankAccount, 'Bank account created successfully');
  }

  async updateBankAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateBankAccountDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const bankAccount = await bankAccountService.updateBankAccount(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, bankAccount, 'Bank account updated successfully');
  }

  async deleteBankAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await bankAccountService.deleteBankAccount(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Bank account deleted successfully');
  }
}

export const bankAccountController = new BankAccountController();

