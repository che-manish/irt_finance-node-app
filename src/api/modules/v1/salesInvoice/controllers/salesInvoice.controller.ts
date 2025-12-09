import { Response, NextFunction } from 'express';
import { salesInvoiceService } from '../services/salesInvoice.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { paginate } from '../../../../../shared/utils/helpers';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';

export class SalesInvoiceController {
  async getAllSalesInvoices(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const {
        companyId,
        customer,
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
      if (customer && customer !== '') filters.customer = customer as string;
      if (status && status !== '') filters.status = status as string;
      if (isReturn !== undefined && isReturn !== '') filters.isReturn = isReturn === 'true';
      if (fromDate && fromDate !== '') filters.fromDate = new Date(fromDate as string);
      if (toDate && toDate !== '') filters.toDate = new Date(toDate as string);
      if (search && search !== '') filters.search = search as string;

      const invoices = await salesInvoiceService.getAllSalesInvoices(filters);
      
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const paginated = paginate(invoices, pageNum, limitNum);

      return ResponseHandler.success(
        res,
        paginated.data,
        'Sales invoices retrieved successfully',
        200,
        paginated.meta
      );
    } catch (error) {
      next(error);
    }
  }

  async getSalesInvoiceById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const invoice = await salesInvoiceService.getSalesInvoiceById(id);
      return ResponseHandler.success(res, invoice, 'Sales invoice retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async createSalesInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await salesInvoiceService.createSalesInvoice(
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.created(res, invoice, 'Sales invoice created successfully');
    } catch (error) {
      next(error);
    }
  }

  async updateSalesInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await salesInvoiceService.updateSalesInvoice(
        id,
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, invoice, 'Sales invoice updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deleteSalesInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await salesInvoiceService.deleteSalesInvoice(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, invoice, 'Sales invoice deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  async submitSalesInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await salesInvoiceService.submitSalesInvoice(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, invoice, 'Sales invoice submitted successfully');
    } catch (error) {
      next(error);
    }
  }

  async cancelSalesInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const invoice = await salesInvoiceService.cancelSalesInvoice(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, invoice, 'Sales invoice cancelled successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const salesInvoiceController = new SalesInvoiceController();

