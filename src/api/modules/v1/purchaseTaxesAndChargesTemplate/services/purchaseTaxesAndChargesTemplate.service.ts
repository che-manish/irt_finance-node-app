import { purchaseTaxesAndChargesTemplateRepository } from '../repositories/purchaseTaxesAndChargesTemplate.repository';
import {
  CreatePurchaseTaxesAndChargesTemplateDto,
  UpdatePurchaseTaxesAndChargesTemplateDto,
  PurchaseTaxesAndChargesTemplateResponse,
  GetPurchaseTaxesAndChargesTemplatesQuery,
} from '../types/purchaseTaxesAndChargesTemplate.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { purchaseTaxesAndChargesTemplateValidation } from './purchaseTaxesAndChargesTemplate.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewPurchaseTaxesAndCharges } from '../../../../../db/schema';
import { purchaseTaxesAndChargesTemplateBusinessLogic } from './purchaseTaxesAndChargesTemplate.businessLogic';

export class PurchaseTaxesAndChargesTemplateService {
  /**
   * Get all purchase taxes and charges templates with filters
   */
  async getAllPurchaseTaxesAndChargesTemplates(filters?: GetPurchaseTaxesAndChargesTemplatesQuery): Promise<{
    data: PurchaseTaxesAndChargesTemplateResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await purchaseTaxesAndChargesTemplateRepository.findAll(filters);

    // Fetch taxes for each template
    const templatesWithTaxes = await Promise.all(
      result.data.map(async (template) => {
        const taxes = await purchaseTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);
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
   * Get purchase taxes and charges template by ID
   */
  async getPurchaseTaxesAndChargesTemplateById(id: string): Promise<PurchaseTaxesAndChargesTemplateResponse> {
    const template = await purchaseTaxesAndChargesTemplateRepository.findById(id);
    if (!template) {
      throw new NotFoundError(`Purchase Taxes and Charges Template ${id} not found`);
    }

    const taxes = await purchaseTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);

    return {
      ...template,
      taxes,
    };
  }

  /**
   * Create purchase taxes and charges template
   */
  async createPurchaseTaxesAndChargesTemplate(
    data: CreatePurchaseTaxesAndChargesTemplateDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<PurchaseTaxesAndChargesTemplateResponse> {
    // Validate company and tax category
    await purchaseTaxesAndChargesTemplateValidation.validateCompany(data.companyId);
    if (data.taxCategoryId) {
      await purchaseTaxesAndChargesTemplateValidation.validateTaxCategory(data.taxCategoryId);
    }

    // Validate all taxes
    for (const tax of data.taxes) {
      await purchaseTaxesAndChargesTemplateValidation.validateAccount(tax.accountHeadId);
      if (tax.costCenterId) {
        await purchaseTaxesAndChargesTemplateValidation.validateCostCenterExists(tax.costCenterId);
      }
    }

    // Validate template data
    await purchaseTaxesAndChargesTemplateValidation.validatePurchaseTaxesAndChargesTemplate(data);

    // Prepare taxes
    const taxes: NewPurchaseTaxesAndCharges[] = data.taxes.map((t) => ({
      purchaseTaxesAndChargesTemplateId: '', // Will be set by repository
      chargeType: t.chargeType,
      rowId: t.rowId || null,
      accountHeadId: t.accountHeadId,
      description: t.description,
      rate: t.rate || null,
      costCenterId: t.costCenterId || null,
      project: t.project || null,
      includedInPrintRate: t.includedInPrintRate || false,
      includedInPaidAmount: t.includedInPaidAmount || false,
      setByItemTaxTemplate: t.setByItemTaxTemplate || false,
      dontRecomputeTax: t.dontRecomputeTax || false,
    }));

    // Create template
    const template = await purchaseTaxesAndChargesTemplateRepository.create(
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
        'Purchase Taxes and Charges Template',
        template.id,
        `Created Purchase Taxes and Charges Template: ${data.title}`,
        { ...data }
      );
    }

    const templateTaxes = await purchaseTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);

    return {
      ...template,
      taxes: templateTaxes,
    };
  }

  /**
   * Update purchase taxes and charges template
   */
  async updatePurchaseTaxesAndChargesTemplate(
    id: string,
    data: UpdatePurchaseTaxesAndChargesTemplateDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<PurchaseTaxesAndChargesTemplateResponse> {
    // Check if template exists
    const existing = await purchaseTaxesAndChargesTemplateRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Purchase Taxes and Charges Template ${id} not found`);
    }

    // Validate company and tax category if provided
    if (data.companyId) {
      await purchaseTaxesAndChargesTemplateValidation.validateCompany(data.companyId);
    }
    if (data.taxCategoryId) {
      await purchaseTaxesAndChargesTemplateValidation.validateTaxCategory(data.taxCategoryId);
    }

    // Validate all taxes if provided
    if (data.taxes) {
      for (const tax of data.taxes) {
        await purchaseTaxesAndChargesTemplateValidation.validateAccount(tax.accountHeadId);
        if (tax.costCenterId) {
          await purchaseTaxesAndChargesTemplateValidation.validateCostCenterExists(tax.costCenterId);
        }
      }
    }

    // Validate template data
    await purchaseTaxesAndChargesTemplateValidation.validatePurchaseTaxesAndChargesTemplate(
      {
        ...data,
        companyId: data.companyId || existing.companyId,
      },
      id
    );

    // Get previous data for activity log
    const previousTaxes = await purchaseTaxesAndChargesTemplateRepository.findTaxesByTemplateId(id);
    const previousData = {
      ...existing,
      taxes: previousTaxes,
    };

    // Prepare taxes if provided
    const taxes: NewPurchaseTaxesAndCharges[] | undefined = data.taxes
      ? data.taxes.map((t) => ({
          purchaseTaxesAndChargesTemplateId: id,
          chargeType: t.chargeType,
          rowId: t.rowId || null,
          accountHeadId: t.accountHeadId,
          description: t.description,
          rate: t.rate || null,
          costCenterId: t.costCenterId || null,
          project: t.project || null,
          includedInPrintRate: t.includedInPrintRate || false,
          includedInPaidAmount: t.includedInPaidAmount || false,
          setByItemTaxTemplate: t.setByItemTaxTemplate || false,
          dontRecomputeTax: t.dontRecomputeTax || false,
        }))
      : undefined;

    // Update template
    const template = await purchaseTaxesAndChargesTemplateRepository.update(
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
      const currentTaxes = await purchaseTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);
      await activityLogger.logUpdate(
        userId,
        'Purchase Taxes and Charges Template',
        template.id,
        previousData,
        { ...template, taxes: currentTaxes },
        `Updated Purchase Taxes and Charges Template: ${template.title}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    const templateTaxes = await purchaseTaxesAndChargesTemplateRepository.findTaxesByTemplateId(template.id);

    return {
      ...template,
      taxes: templateTaxes,
    };
  }

  /**
   * Delete purchase taxes and charges template (soft delete)
   */
  async deletePurchaseTaxesAndChargesTemplate(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; title: string }> {
    // Check if template exists
    const template = await purchaseTaxesAndChargesTemplateRepository.findById(id);
    if (!template) {
      throw new NotFoundError(`Purchase Taxes and Charges Template ${id} not found`);
    }

    // Cannot delete default template
    if (template.isDefault) {
      throw new NotFoundError('Cannot delete default template. Unset as default first.');
    }

    // Soft delete template
    await purchaseTaxesAndChargesTemplateRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Purchase Taxes and Charges Template',
        template.id,
        `Deleted Purchase Taxes and Charges Template: ${template.title}`,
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
    template: PurchaseTaxesAndChargesTemplateResponse,
    netTotal: number,
    baseNetTotal: number,
    conversionRate: number = 1
  ) {
    return purchaseTaxesAndChargesTemplateBusinessLogic.calculateTaxes(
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
    template: PurchaseTaxesAndChargesTemplateResponse,
    netTotal: number,
    baseNetTotal: number,
    conversionRate: number = 1
  ) {
    return purchaseTaxesAndChargesTemplateBusinessLogic.applyTaxTemplate(
      template,
      netTotal,
      baseNetTotal,
      conversionRate
    );
  }
}

export const purchaseTaxesAndChargesTemplateService = new PurchaseTaxesAndChargesTemplateService();

