import { salesTaxesAndChargesTemplateRepository } from '../repositories/salesTaxesAndChargesTemplate.repository';
import {
  CreateSalesTaxesAndChargesTemplateDto,
  UpdateSalesTaxesAndChargesTemplateDto,
  SalesTaxesAndChargesTemplateResponse,
  GetSalesTaxesAndChargesTemplatesQuery,
} from '../types/salesTaxesAndChargesTemplate.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { salesTaxesAndChargesTemplateValidation } from './salesTaxesAndChargesTemplate.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewSalesTaxesAndCharges } from '../../../../../db/schema';
import { salesTaxesAndChargesTemplateBusinessLogic } from './salesTaxesAndChargesTemplate.businessLogic';

export class SalesTaxesAndChargesTemplateService {
  /**
   * Get all sales taxes and charges templates with filters
   */
  async getAllSalesTaxesAndChargesTemplates(filters?: GetSalesTaxesAndChargesTemplatesQuery): Promise<{
    data: SalesTaxesAndChargesTemplateResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await salesTaxesAndChargesTemplateRepository.findAll(filters);

    // Fetch taxes for each template
    const templatesWithTaxes = await Promise.all(
      result.data.map(async (template) => {
        const taxes = await salesTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);
        return {
          ...template,
          taxes,
        };
      })
    );

    return {
      data: templatesWithTaxes,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get sales taxes and charges template by ID
   */
  async getSalesTaxesAndChargesTemplateById(id: string): Promise<SalesTaxesAndChargesTemplateResponse> {
    const template = await salesTaxesAndChargesTemplateRepository.findById(id);
    if (!template) {
      throw new NotFoundError(`Sales Taxes and Charges Template ${id} not found`);
    }

    const taxes = await salesTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);

    return {
      ...template,
      taxes,
    };
  }

  /**
   * Create sales taxes and charges template
   */
  async createSalesTaxesAndChargesTemplate(
    data: CreateSalesTaxesAndChargesTemplateDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<SalesTaxesAndChargesTemplateResponse> {
    // Validate company and tax category
    await salesTaxesAndChargesTemplateValidation.validateCompany(data.companyId);
    if (data.taxCategoryId) {
      await salesTaxesAndChargesTemplateValidation.validateTaxCategory(data.taxCategoryId);
    }

    // Validate all taxes
    for (const tax of data.taxes) {
      await salesTaxesAndChargesTemplateValidation.validateAccount(tax.accountHeadId);
      if (tax.costCenterId) {
        await salesTaxesAndChargesTemplateValidation.validateCostCenterExists(tax.costCenterId);
      }
    }

    // Validate template data
    await salesTaxesAndChargesTemplateValidation.validateSalesTaxesAndChargesTemplate(data);

    // Prepare taxes
    const taxes: NewSalesTaxesAndCharges[] = data.taxes.map((t) => ({
      salesTaxesAndChargesTemplateId: '', // Will be set by repository
      chargeType: t.chargeType,
      rowId: t.rowId || null,
      accountHeadId: t.accountHeadId,
      description: t.description,
      rate: t.rate || null,
      costCenterId: t.costCenterId || null,
      project: t.project || null,
      includedInPrintRate: t.includedInPrintRate || false,
      includedInPaidAmount: t.includedInPaidAmount || false,
    }));

    // Create template
    const template = await salesTaxesAndChargesTemplateRepository.create(
      {
        title: data.title,
        companyId: data.companyId,
        taxCategoryId: data.taxCategoryId || null,
        isDefault: data.isDefault || false,
        isActive: true,
        createdBy: userId,
        updatedBy: userId,
      },
      taxes
    );

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Sales Taxes and Charges Template',
        template.id,
        `Created Sales Taxes and Charges Template: ${data.title}`,
        { ...data }
      );
    }

    const templateTaxes = await salesTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);

    return {
      ...template,
      taxes: templateTaxes,
    };
  }

  /**
   * Update sales taxes and charges template
   */
  async updateSalesTaxesAndChargesTemplate(
    id: string,
    data: UpdateSalesTaxesAndChargesTemplateDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<SalesTaxesAndChargesTemplateResponse> {
    // Check if template exists
    const existing = await salesTaxesAndChargesTemplateRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Sales Taxes and Charges Template ${id} not found`);
    }

    // Validate company and tax category if provided
    if (data.companyId) {
      await salesTaxesAndChargesTemplateValidation.validateCompany(data.companyId);
    }
    if (data.taxCategoryId) {
      await salesTaxesAndChargesTemplateValidation.validateTaxCategory(data.taxCategoryId);
    }

    // Validate all taxes if provided
    if (data.taxes) {
      for (const tax of data.taxes) {
        await salesTaxesAndChargesTemplateValidation.validateAccount(tax.accountHeadId);
        if (tax.costCenterId) {
          await salesTaxesAndChargesTemplateValidation.validateCostCenterExists(tax.costCenterId);
        }
      }
    }

    // Validate template data
    await salesTaxesAndChargesTemplateValidation.validateSalesTaxesAndChargesTemplate(
      {
        ...data,
        companyId: data.companyId || existing.companyId,
      },
      id
    );

    // Get previous data for activity log
    const previousTaxes = await salesTaxesAndChargesTemplateRepository.findTaxesByTemplateId(id);
    const previousData = {
      ...existing,
      taxes: previousTaxes,
    };

    // Prepare taxes if provided
    const taxes: NewSalesTaxesAndCharges[] | undefined = data.taxes
      ? data.taxes.map((t) => ({
          salesTaxesAndChargesTemplateId: id,
          chargeType: t.chargeType,
          rowId: t.rowId || null,
          accountHeadId: t.accountHeadId,
          description: t.description,
          rate: t.rate || null,
          costCenterId: t.costCenterId || null,
          project: t.project || null,
          includedInPrintRate: t.includedInPrintRate || false,
          includedInPaidAmount: t.includedInPaidAmount || false,
        }))
      : undefined;

    // Update template
    const template = await salesTaxesAndChargesTemplateRepository.update(
      id,
      {
        title: data.title,
        companyId: data.companyId,
        taxCategoryId: data.taxCategoryId,
        isDefault: data.isDefault,
        updatedBy: userId,
      },
      taxes
    );

    // Log activity
    if (userId) {
      const currentTaxes = await salesTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);
      await activityLogger.logUpdate(
        userId,
        'Sales Taxes and Charges Template',
        template.id,
        previousData,
        { ...template, taxes: currentTaxes },
        `Updated Sales Taxes and Charges Template: ${template.title}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    const templateTaxes = await salesTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);

    return {
      ...template,
      taxes: templateTaxes,
    };
  }

  /**
   * Delete sales taxes and charges template (soft delete)
   */
  async deleteSalesTaxesAndChargesTemplate(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; title: string }> {
    // Check if template exists
    const template = await salesTaxesAndChargesTemplateRepository.findById(id);
    if (!template) {
      throw new NotFoundError(`Sales Taxes and Charges Template ${id} not found`);
    }

    // Cannot delete default template
    if (template.isDefault) {
      throw new NotFoundError('Cannot delete default template. Unset as default first.');
    }

    // Soft delete template
    await salesTaxesAndChargesTemplateRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Sales Taxes and Charges Template',
        template.id,
        `Deleted Sales Taxes and Charges Template: ${template.title}`,
        template
      );
    }

    return {
      id: template.id,
      title: template.title,
    };
  }

  /**
   * Calculate taxes from template
   * Uses business logic to calculate tax amounts
   */
  calculateTaxes(
    template: SalesTaxesAndChargesTemplateResponse,
    netTotal: number,
    baseNetTotal: number,
    conversionRate: number = 1
  ) {
    return salesTaxesAndChargesTemplateBusinessLogic.calculateTaxes(
      template,
      netTotal,
      baseNetTotal,
      conversionRate
    );
  }

  /**
   * Apply tax template to a transaction
   * Uses business logic to apply tax template
   */
  applyTaxTemplate(
    template: SalesTaxesAndChargesTemplateResponse,
    netTotal: number,
    baseNetTotal: number,
    conversionRate: number = 1
  ) {
    return salesTaxesAndChargesTemplateBusinessLogic.applyTaxTemplate(
      template,
      netTotal,
      baseNetTotal,
      conversionRate
    );
  }
}

export const salesTaxesAndChargesTemplateService = new SalesTaxesAndChargesTemplateService();

