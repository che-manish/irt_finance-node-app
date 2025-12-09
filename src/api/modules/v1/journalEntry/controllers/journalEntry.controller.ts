import { Response, NextFunction } from 'express';
import { journalEntryService } from '../services/journalEntry.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { paginate } from '../../../../../shared/utils/helpers';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';

export class JournalEntryController {
  async getAllJournalEntries(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const {
        companyId,
        voucherType,
        status,
        fromDate,
        toDate,
        search,
        page = '1',
        limit = '10',
      } = req.query;

      const filters: any = {};
      if (companyId && companyId !== '') filters.companyId = companyId as string;
      if (voucherType && voucherType !== '') filters.voucherType = voucherType as string;
      if (status && status !== '') filters.status = status as string;
      if (fromDate && fromDate !== '') filters.fromDate = new Date(fromDate as string);
      if (toDate && toDate !== '') filters.toDate = new Date(toDate as string);
      if (search && search !== '') filters.search = search as string;

      const entries = await journalEntryService.getAllJournalEntries(filters);
      
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const paginated = paginate(entries, pageNum, limitNum);

      return ResponseHandler.success(
        res,
        paginated.data,
        'Journal entries retrieved successfully',
        200,
        paginated.meta
      );
    } catch (error) {
      next(error);
    }
  }

  async getJournalEntryById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const entry = await journalEntryService.getJournalEntryById(id);
      return ResponseHandler.success(res, entry, 'Journal entry retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async createJournalEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await journalEntryService.createJournalEntry(
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.created(res, entry, 'Journal entry created successfully');
    } catch (error) {
      next(error);
    }
  }

  async updateJournalEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await journalEntryService.updateJournalEntry(
        id,
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, entry, 'Journal entry updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deleteJournalEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await journalEntryService.deleteJournalEntry(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, entry, 'Journal entry deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  async submitJournalEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await journalEntryService.submitJournalEntry(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, entry, 'Journal entry submitted successfully');
    } catch (error) {
      next(error);
    }
  }

  async cancelJournalEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await journalEntryService.cancelJournalEntry(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, entry, 'Journal entry cancelled successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const journalEntryController = new JournalEntryController();

