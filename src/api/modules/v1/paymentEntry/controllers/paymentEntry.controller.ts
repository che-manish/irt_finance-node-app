import { Response, NextFunction } from 'express';
import { paymentEntryService } from '../services/paymentEntry.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { paginate } from '../../../../../shared/utils/helpers';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';

export class PaymentEntryController {
  async getAllPaymentEntries(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const {
        companyId,
        paymentType,
        status,
        partyType,
        party,
        fromDate,
        toDate,
        search,
        page = '1',
        limit = '10',
      } = req.query;

      const filters: any = {};
      if (companyId && companyId !== '') filters.companyId = companyId as string;
      if (paymentType && paymentType !== '') filters.paymentType = paymentType as string;
      if (status && status !== '') filters.status = status as string;
      if (partyType && partyType !== '') filters.partyType = partyType as string;
      if (party && party !== '') filters.party = party as string;
      if (fromDate && fromDate !== '') filters.fromDate = new Date(fromDate as string);
      if (toDate && toDate !== '') filters.toDate = new Date(toDate as string);
      if (search && search !== '') filters.search = search as string;

      const entries = await paymentEntryService.getAllPaymentEntries(filters);
      
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const paginated = paginate(entries, pageNum, limitNum);

      return ResponseHandler.success(
        res,
        paginated.data,
        'Payment entries retrieved successfully',
        200,
        paginated.meta
      );
    } catch (error) {
      next(error);
    }
  }

  async getPaymentEntryById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const entry = await paymentEntryService.getPaymentEntryById(id);
      return ResponseHandler.success(res, entry, 'Payment entry retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async createPaymentEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await paymentEntryService.createPaymentEntry(
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.created(res, entry, 'Payment entry created successfully');
    } catch (error) {
      next(error);
    }
  }

  async updatePaymentEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await paymentEntryService.updatePaymentEntry(
        id,
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, entry, 'Payment entry updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deletePaymentEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await paymentEntryService.deletePaymentEntry(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, entry, 'Payment entry deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  async submitPaymentEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await paymentEntryService.submitPaymentEntry(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, entry, 'Payment entry submitted successfully');
    } catch (error) {
      next(error);
    }
  }

  async cancelPaymentEntry(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const entry = await paymentEntryService.cancelPaymentEntry(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, entry, 'Payment entry cancelled successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const paymentEntryController = new PaymentEntryController();

