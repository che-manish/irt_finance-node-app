import { CreateTaxRuleDto, UpdateTaxRuleDto } from '../types/taxRule.types';
import { UnprocessableEntityError, ConflictError } from '../../../../../shared/utils/errors';
import { taxRuleRepository } from '../repositories/taxRule.repository';

export class TaxRuleValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateTaxRule(
    data: CreateTaxRuleDto | UpdateTaxRuleDto,
    taxRuleId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    this.validateTaxTemplate(data);
    this.validateFromToDates(data);
    await this.validateFilters(data, taxRuleId);
  }

  /**
   * Replicate Frappe's validate_tax_template()
   */
  private validateTaxTemplate(data: CreateTaxRuleDto | UpdateTaxRuleDto): void {
    if (!data.taxType) {
      return; // Will be validated in service layer
    }

    if (data.taxType === 'Sales') {
      // For Sales, purchase_tax_template, supplier, and supplier_group should be null
      if (data.purchaseTaxTemplate || data.supplier || data.supplierGroup) {
        throw new UnprocessableEntityError(
          'For Sales tax type, purchase tax template, supplier, and supplier group should not be set'
        );
      }
      // If customer is set, customer_group should be null
      if (data.customer && data.customerGroup) {
        throw new UnprocessableEntityError('If customer is set, customer group should not be set');
      }
    } else if (data.taxType === 'Purchase') {
      // For Purchase, sales_tax_template, customer, and customer_group should be null
      if (data.salesTaxTemplate || data.customer || data.customerGroup) {
        throw new UnprocessableEntityError(
          'For Purchase tax type, sales tax template, customer, and customer group should not be set'
        );
      }
      // If supplier is set, supplier_group should be null
      if (data.supplier && data.supplierGroup) {
        throw new UnprocessableEntityError('If supplier is set, supplier group should not be set');
      }
    }

    // Tax template is mandatory
    if (!data.salesTaxTemplate && !data.purchaseTaxTemplate) {
      throw new UnprocessableEntityError('Tax Template is mandatory');
    }
  }

  /**
   * Replicate Frappe's validate_from_to_dates()
   */
  private validateFromToDates(data: CreateTaxRuleDto | UpdateTaxRuleDto): void {
    if (data.fromDate && data.toDate) {
      const fromDate = new Date(data.fromDate);
      const toDate = new Date(data.toDate);

      if (fromDate >= toDate) {
        throw new UnprocessableEntityError('From Date cannot be after or equal to To Date');
      }
    }
  }

  /**
   * Replicate Frappe's validate_filters()
   * Checks for conflicting tax rules with same priority
   */
  private async validateFilters(
    data: CreateTaxRuleDto | UpdateTaxRuleDto,
    taxRuleId?: string
  ): Promise<void> {
    if (!data.taxType) {
      return; // Will be validated in service layer
    }

    // Build filter object for conflict checking
    const filterData: any = {
      taxType: data.taxType,
      customer: data.customer || null,
      customerGroup: data.customerGroup || null,
      supplier: data.supplier || null,
      supplierGroup: data.supplierGroup || null,
      item: data.item || null,
      itemGroup: data.itemGroup || null,
      billingCity: data.billingCity || null,
      billingCounty: data.billingCounty || null,
      billingState: data.billingState || null,
      billingZipcode: data.billingZipcode || null,
      billingCountry: data.billingCountry || null,
      shippingCity: data.shippingCity || null,
      shippingCounty: data.shippingCounty || null,
      shippingState: data.shippingState || null,
      shippingZipcode: data.shippingZipcode || null,
      shippingCountry: data.shippingCountry || null,
      taxCategoryId: data.taxCategoryId || null,
      companyId: data.companyId || null,
      fromDate: data.fromDate || null,
      toDate: data.toDate || null,
    };

    // Find conflicting tax rules
    const conflictingRules = await taxRuleRepository.findConflictingTaxRules(filterData, taxRuleId);

    if (conflictingRules.length > 0) {
      const priority = data.priority || 1;
      const conflictingRule = conflictingRules.find((rule) => rule.priority === priority);

      if (conflictingRule) {
        throw new ConflictError(`Tax Rule conflicts with existing rule (priority: ${priority})`);
      }
    }
  }
}

export const taxRuleValidation = new TaxRuleValidation();

