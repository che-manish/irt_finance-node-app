import { Response, NextFunction } from 'express';
import { purchaseInvoiceService } from '../services/purchaseInvoice.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { paginate } from '../../../../../shared/utils/helpers';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';

export class PurchaseInvoiceController {
  async getAllPurchaseInvoices(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const {
        companyId,
        supplier,
        status,
        isReturn,
        fromDate,
        toDate,
        search,
        page = '1',
        limit = '10',
      } = req.query;

      const filters: any = {};
      if (companyId && companyId !== '') filters.companyId = companyId as string;
      if (supplier && supplier !== '') filters.supplier = supplier as string;
      if (status && status !== '') filters.status = status as string;
      if (isReturn !== undefined && isReturn !== '') filters.isReturn = isReturn === 'true';
      if (fromDate && fromDate !== '') filters.fromDate = new Date(fromDate as string);
      if (toDate && toDate !== '') filters.toDate = new Date(toDate as string);
      if (search && search !== '') filters.search = search as string;

      const invoices = await purchaseInvoiceService.getAllPurchaseInvoices(filters);
      
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const paginated = paginate(invoices, pageNum, limitNum);

      return ResponseHandler.success(
        res,
        paginated.data,
        'Purchase invoices retrieved successfully',
        200,
        paginated.meta
      );
    } catch (error) {
      next(error);
    }
  }

  async getPurchaseInvoiceById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const invoice = await purchaseInvoiceService.getPurchaseInvoiceById(id);
      return ResponseHandler.success(res, invoice, 'Purchase invoice retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async createPurchaseInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await purchaseInvoiceService.createPurchaseInvoice(
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.created(res, invoice, 'Purchase invoice created successfully');
    } catch (error) {
      next(error);
    }
  }

  async updatePurchaseInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await purchaseInvoiceService.updatePurchaseInvoice(
        id,
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, invoice, 'Purchase invoice updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deletePurchaseInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await purchaseInvoiceService.deletePurchaseInvoice(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, invoice, 'Purchase invoice deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  async submitPurchaseInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await purchaseInvoiceService.submitPurchaseInvoice(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, invoice, 'Purchase invoice submitted successfully');
    } catch (error) {
      next(error);
    }
  }

  async cancelPurchaseInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await purchaseInvoiceService.cancelPurchaseInvoice(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, invoice, 'Purchase invoice cancelled successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const purchaseInvoiceController = new PurchaseInvoiceController();

