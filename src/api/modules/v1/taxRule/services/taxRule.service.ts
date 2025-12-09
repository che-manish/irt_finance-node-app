import { taxRuleRepository } from '../repositories/taxRule.repository';
import { CreateTaxRuleDto, UpdateTaxRuleDto, TaxRuleResponse, GetTaxRulesQuery } from '../types/taxRule.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { taxRuleValidation } from './taxRule.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewTaxRule } from '../../../../../db/schema';
import { taxRuleBusinessLogic, TaxRuleMatchArgs } from './taxRule.businessLogic';

export class TaxRuleService {
  /**
   * Get all tax rules with filters
   */
  async getAllTaxRules(filters?: GetTaxRulesQuery): Promise<{
    data: TaxRuleResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await taxRuleRepository.findAll(filters);
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get tax rule by ID
   */
  async getTaxRuleById(id: string): Promise<TaxRuleResponse> {
    const taxRule = await taxRuleRepository.findById(id);
    if (!taxRule) {
      throw new NotFoundError(`Tax Rule ${id} not found`);
    }
    return taxRule;
  }

  /**
   * Create tax rule
   */
  async createTaxRule(
    data: CreateTaxRuleDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<TaxRuleResponse> {
    // Validate tax rule data
    await taxRuleValidation.validateTaxRule(data);

    // Prepare tax rule data
    const taxRuleData: NewTaxRule = {
      taxType: data.taxType,
      useForShoppingCart: data.useForShoppingCart ?? false,
      salesTaxTemplate: data.salesTaxTemplate || null,
      purchaseTaxTemplate: data.purchaseTaxTemplate || null,
      customer: data.customer || null,
      supplier: data.supplier || null,
      item: data.item || null,
      billingCity: data.billingCity || null,
      billingCounty: data.billingCounty || null,
      billingState: data.billingState || null,
      billingZipcode: data.billingZipcode || null,
      billingCountry: data.billingCountry || null,
      taxCategoryId: data.taxCategoryId || null,
      customerGroup: data.customerGroup || null,
      supplierGroup: data.supplierGroup || null,
      itemGroup: data.itemGroup || null,
      shippingCity: data.shippingCity || null,
      shippingCounty: data.shippingCounty || null,
      shippingState: data.shippingState || null,
      shippingZipcode: data.shippingZipcode || null,
      shippingCountry: data.shippingCountry || null,
      fromDate: data.fromDate || null,
      toDate: data.toDate || null,
      priority: data.priority || 1,
      companyId: data.companyId || null,
      isActive: true,
      createdBy: userId,
      updatedBy: userId,
    };

    // Create tax rule
    const taxRule = await taxRuleRepository.create(taxRuleData);

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Tax Rule',
        taxRule.id,
        `Created Tax Rule: ${taxRule.taxType} (Priority: ${taxRule.priority})`,
        { ...data }
      );
    }

    return taxRule;
  }

  /**
   * Update tax rule
   */
  async updateTaxRule(
    id: string,
    data: UpdateTaxRuleDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<TaxRuleResponse> {
    // Check if tax rule exists
    const existing = await taxRuleRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Tax Rule ${id} not found`);
    }

    // Validate tax rule data
    await taxRuleValidation.validateTaxRule(data, id);

    // Get previous data for activity log
    const previousData = { ...existing };

    // Prepare update data
    const updateData: Partial<NewTaxRule> = {};
    if (data.taxType !== undefined) updateData.taxType = data.taxType;
    if (data.useForShoppingCart !== undefined) updateData.useForShoppingCart = data.useForShoppingCart;
    if (data.salesTaxTemplate !== undefined) updateData.salesTaxTemplate = data.salesTaxTemplate || null;
    if (data.purchaseTaxTemplate !== undefined) updateData.purchaseTaxTemplate = data.purchaseTaxTemplate || null;
    if (data.customer !== undefined) updateData.customer = data.customer || null;
    if (data.supplier !== undefined) updateData.supplier = data.supplier || null;
    if (data.item !== undefined) updateData.item = data.item || null;
    if (data.billingCity !== undefined) updateData.billingCity = data.billingCity || null;
    if (data.billingCounty !== undefined) updateData.billingCounty = data.billingCounty || null;
    if (data.billingState !== undefined) updateData.billingState = data.billingState || null;
    if (data.billingZipcode !== undefined) updateData.billingZipcode = data.billingZipcode || null;
    if (data.billingCountry !== undefined) updateData.billingCountry = data.billingCountry || null;
    if (data.taxCategoryId !== undefined) updateData.taxCategoryId = data.taxCategoryId || null;
    if (data.customerGroup !== undefined) updateData.customerGroup = data.customerGroup || null;
    if (data.supplierGroup !== undefined) updateData.supplierGroup = data.supplierGroup || null;
    if (data.itemGroup !== undefined) updateData.itemGroup = data.itemGroup || null;
    if (data.shippingCity !== undefined) updateData.shippingCity = data.shippingCity || null;
    if (data.shippingCounty !== undefined) updateData.shippingCounty = data.shippingCounty || null;
    if (data.shippingState !== undefined) updateData.shippingState = data.shippingState || null;
    if (data.shippingZipcode !== undefined) updateData.shippingZipcode = data.shippingZipcode || null;
    if (data.shippingCountry !== undefined) updateData.shippingCountry = data.shippingCountry || null;
    if (data.fromDate !== undefined) updateData.fromDate = data.fromDate || null;
    if (data.toDate !== undefined) updateData.toDate = data.toDate || null;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.companyId !== undefined) updateData.companyId = data.companyId || null;
    updateData.updatedBy = userId;

    // Update tax rule
    const taxRule = await taxRuleRepository.update(id, updateData);

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Tax Rule',
        taxRule.id,
        previousData,
        taxRule,
        `Updated Tax Rule: ${taxRule.taxType} (Priority: ${taxRule.priority})`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return taxRule;
  }

  /**
   * Get applicable tax rule for a transaction
   * Uses business logic to find matching tax rule
   */
  async getApplicableTaxRule(
    postingDate: string,
    args: TaxRuleMatchArgs,
    companyId: string
  ): Promise<{
    taxTemplate: string | null;
    taxType: 'Sales' | 'Purchase' | null;
  } | null> {
    return taxRuleBusinessLogic.getApplicableTaxRule(postingDate, args, companyId);
  }

  /**
   * Apply tax rule to a transaction
   * Returns the tax template ID to use
   */
  async applyTaxRule(
    postingDate: string,
    args: TaxRuleMatchArgs,
    companyId: string
  ): Promise<string | null> {
    return taxRuleBusinessLogic.applyTaxRule(postingDate, args, companyId);
  }

  /**
   * Delete tax rule (soft delete)
   */
  async deleteTaxRule(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; taxType: string; priority: number }> {
    // Check if tax rule exists
    const taxRule = await taxRuleRepository.findById(id);
    if (!taxRule) {
      throw new NotFoundError(`Tax Rule ${id} not found`);
    }

    // Soft delete tax rule
    await taxRuleRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Tax Rule',
        taxRule.id,
        `Deleted Tax Rule: ${taxRule.taxType} (Priority: ${taxRule.priority})`,
        taxRule
      );
    }

    return {
      id: taxRule.id,
      taxType: taxRule.taxType,
      priority: taxRule.priority,
    };
  }
}

export const taxRuleService = new TaxRuleService();

