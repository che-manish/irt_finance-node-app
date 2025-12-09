import { companyRepository } from '../repositories/company.repository';
import { CreateCompanyDto, UpdateCompanyDto, CompanyResponse, GetCompaniesQuery } from '../types/company.types';
import { NotFoundError, ConflictError } from '../../../../../shared/utils/errors';
import { companyValidation } from './company.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { companyBusinessLogic } from './company.businessLogic';

export class CompanyService {
  /**
   * Get all companies with filters
   */
  async getAllCompanies(filters?: GetCompaniesQuery): Promise<{
    data: CompanyResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await companyRepository.findAll(filters);
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get company by ID
   */
  async getCompanyById(id: string): Promise<CompanyResponse> {
    const company = await companyRepository.findById(id);
    if (!company) {
      throw new NotFoundError(`Company ${id} not found`);
    }
    return company;
  }

  /**
   * Create company
   */
  async createCompany(
    data: CreateCompanyDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<CompanyResponse> {
    // Validate company data
    await companyValidation.validateCompany(data);

    // Check if company name already exists
    const nameExists = await companyRepository.nameExists(data.name);
    if (nameExists) {
      throw new ConflictError(`Company with name ${data.name} already exists`);
    }

    // Create company
    const company = await companyRepository.create({
      name: data.name,
      companyName: data.companyName || data.name,
      abbr: data.abbr,
      defaultCurrency: data.defaultCurrency || 'USD',
      country: data.country,
      isGroup: data.isGroup || false,
      parentCompany: data.parentCompany,
      createdBy: userId,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Company',
        company.id,
        `Created Company: ${company.name}`,
        { ...data }
      );
    }

    return company;
  }

  /**
   * Update company
   */
  async updateCompany(
    id: string,
    data: UpdateCompanyDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<CompanyResponse> {
    // Check if company exists
    const existing = await companyRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Company ${id} not found`);
    }

    // Validate company data
    await companyValidation.validateCompany(data, id);

    // Check if name already exists (if changing)
    if (data.name && data.name !== existing.name) {
      const nameExists = await companyRepository.nameExists(data.name, id);
      if (nameExists) {
        throw new ConflictError(`Company with name ${data.name} already exists`);
      }
    }

    // Get previous data for activity log
    const previousData = { ...existing };

    // Update company
    const company = await companyRepository.update(id, {
      ...data,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Company',
        company.id,
        previousData,
        company,
        `Updated Company: ${company.name}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return company;
  }

  /**
   * Check if company has transactions
   * Uses business logic to check transactions
   */
  async checkIfTransactionsExist(
    companyId: string
  ): Promise<boolean> {
    return companyBusinessLogic.checkIfTransactionsExist(companyId);
  }

  /**
   * Setup taxes and charges for company
   * Uses business logic to setup default taxes
   */
  setupTaxesAndCharges(
    companyId: string
  ): {
    salesTaxTemplate?: string;
    purchaseTaxTemplate?: string;
  } {
    return companyBusinessLogic.setupTaxesAndCharges(companyId);
  }

  /**
   * Delete company
   */
  async deleteCompany(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; name: string }> {
    // Check if company exists
    const company = await companyRepository.findById(id);
    if (!company) {
      throw new NotFoundError(`Company ${id} not found`);
    }

    // Check if company has child companies
    const children = await companyRepository.findByParentId(id);
    if (children.length > 0) {
      throw new ConflictError(`Cannot delete company ${company.name} because it has ${children.length} child company(ies)`);
    }

    // Delete company
    await companyRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Company',
        company.id,
        `Deleted Company: ${company.name}`,
        company
      );
    }

    return {
      id: company.id,
      name: company.name,
    };
  }
}

export const companyService = new CompanyService();

