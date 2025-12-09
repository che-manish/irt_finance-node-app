import { Request, Response } from 'express';
import { companyService } from '../services/company.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateCompanyDto, UpdateCompanyDto, GetCompaniesQuery } from '../types/company.types';

export class CompanyController {
  /**
   * Get all companies
   */
  async getAllCompanies(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetCompaniesQuery = {
      isGroup: rawQuery.isGroup !== undefined && rawQuery.isGroup !== ''
        ? (typeof rawQuery.isGroup === 'string' ? rawQuery.isGroup === 'true' : rawQuery.isGroup)
        : undefined,
      parentCompany: rawQuery.parentCompany && rawQuery.parentCompany !== '' ? rawQuery.parentCompany : undefined,
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await companyService.getAllCompanies(query);
    ResponseHandler.success(res, result.data, 'Companies retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  /**
   * Get company by ID
   */
  async getCompanyById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const company = await companyService.getCompanyById(id);
    ResponseHandler.success(res, company, 'Company retrieved successfully');
  }

  /**
   * Create company
   */
  async createCompany(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateCompanyDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const company = await companyService.createCompany(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, company, 'Company created successfully');
  }

  /**
   * Update company
   */
  async updateCompany(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateCompanyDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const company = await companyService.updateCompany(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, company, 'Company updated successfully');
  }

  /**
   * Delete company
   */
  async deleteCompany(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await companyService.deleteCompany(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Company deleted successfully');
  }
}

export const companyController = new CompanyController();

