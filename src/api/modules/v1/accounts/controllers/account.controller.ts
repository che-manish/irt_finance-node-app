import { Response, NextFunction } from 'express';
import { accountService } from '../services/account.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { paginate } from '../../../../../shared/utils/helpers';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';

export class AccountController {
  async getAllAccounts(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const {
        companyId,
        rootType,
        isGroup,
        search,
        page = '1',
        limit = '10',
      } = req.query;

      const filters: any = {};
      if (companyId && companyId !== '') filters.companyId = companyId as string;
      if (rootType && rootType !== '') filters.rootType = rootType as string;
      if (isGroup !== undefined && isGroup !== '') {
        const isGroupValue = typeof isGroup === 'string' ? isGroup : String(isGroup);
        filters.isGroup = isGroupValue === 'true';
      }
      if (search && search !== '') filters.search = search as string;

      const accounts = await accountService.getAllAccounts(filters);
      
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const paginated = paginate(accounts, pageNum, limitNum);

      return ResponseHandler.success(
        res,
        paginated.data,
        'Accounts retrieved successfully',
        200,
        paginated.meta
      );
    } catch (error) {
      next(error);
    }
  }

  async getAccountById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const account = await accountService.getAccountById(id);
      return ResponseHandler.success(res, account, 'Account retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getAccountTree(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { companyId, rootType } = req.query;
      
      if (!companyId) {
        return ResponseHandler.badRequest(res, 'companyId is required');
      }

      const tree = await accountService.getAccountTree(
        companyId as string,
        rootType as string | undefined
      );
      
      return ResponseHandler.success(res, tree, 'Account tree retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async createAccount(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const account = await accountService.createAccount(
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.created(res, account, 'Account created successfully');
    } catch (error) {
      next(error);
    }
  }

  async updateAccount(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const account = await accountService.updateAccount(
        id,
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, account, 'Account updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deleteAccount(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const account = await accountService.deleteAccount(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, account, 'Account deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const accountController = new AccountController();

