/**
 * Tax Rule Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { taxRuleRepository } from '../repositories/taxRule.repository';

export interface TaxRuleMatchArgs {
  taxCategory?: string;
  customer?: string;
  supplier?: string;
  item?: string;
  customerGroup?: string;
  supplierGroup?: string;
  itemGroup?: string;
  billingCity?: string;
  billingState?: string;
  billingCountry?: string;
  shippingCity?: string;
  shippingState?: string;
  shippingCountry?: string;
  useForShoppingCart?: boolean;
}

export class TaxRuleBusinessLogic {
  /**
   * Replicate Frappe's get_tax_template()
   * Gets applicable tax template based on posting date and filters
   */
  async getApplicableTaxRule(
    postingDate: string,
    args: TaxRuleMatchArgs,
    companyId: string
  ): Promise<{
    taxTemplate: string | null;
    taxType: 'Sales' | 'Purchase' | null;
  } | null> {
    // Find matching tax rules using findAll with filters
    // Note: This is a simplified implementation. Full implementation would need
    // a dedicated repository method that matches all filter fields and date ranges
    const result = await taxRuleRepository.findAll({
      companyId,
      // taxType would need to be determined from args or passed separately
    });
    const matchingRules = result.data.filter(rule => {
      // Check date range
      if (rule.fromDate && new Date(postingDate) < new Date(rule.fromDate)) return false;
      if (rule.toDate && new Date(postingDate) > new Date(rule.toDate)) return false;
      
      // Check filter matches (simplified - would need full matching logic)
      if (args.taxCategory && rule.taxCategoryId !== args.taxCategory) return false;
      if (args.customer && rule.customer !== args.customer) return false;
      if (args.supplier && rule.supplier !== args.supplier) return false;
      // ... more filter checks would go here
      
      return true;
    });

    if (!matchingRules || matchingRules.length === 0) {
      return null;
    }

    // Calculate number of keys matched for each rule
    const rulesWithMatchCount = matchingRules.map(rule => {
      let noOfKeysMatched = 0;
      
      if (args.taxCategory && rule.taxCategoryId === args.taxCategory) noOfKeysMatched++;
      if (args.customer && rule.customer === args.customer) noOfKeysMatched++;
      if (args.supplier && rule.supplier === args.supplier) noOfKeysMatched++;
      if (args.item && rule.item === args.item) noOfKeysMatched++;
      if (args.customerGroup && rule.customerGroup === args.customerGroup) noOfKeysMatched++;
      if (args.supplierGroup && rule.supplierGroup === args.supplierGroup) noOfKeysMatched++;
      if (args.itemGroup && rule.itemGroup === args.itemGroup) noOfKeysMatched++;
      if (args.billingCity && rule.billingCity === args.billingCity) noOfKeysMatched++;
      if (args.billingState && rule.billingState === args.billingState) noOfKeysMatched++;
      if (args.billingCountry && rule.billingCountry === args.billingCountry) noOfKeysMatched++;
      if (args.shippingCity && rule.shippingCity === args.shippingCity) noOfKeysMatched++;
      if (args.shippingState && rule.shippingState === args.shippingState) noOfKeysMatched++;
      if (args.shippingCountry && rule.shippingCountry === args.shippingCountry) noOfKeysMatched++;

      return {
        ...rule,
        noOfKeysMatched,
      };
    });

    // Sort by number of keys matched (descending) and priority (ascending)
    rulesWithMatchCount.sort((a, b) => {
      if (b.noOfKeysMatched !== a.noOfKeysMatched) {
        return b.noOfKeysMatched - a.noOfKeysMatched;
      }
      return (a.priority || 0) - (b.priority || 0);
    });

    const selectedRule = rulesWithMatchCount[0];

    if (!selectedRule) {
      return null;
    }

    // Return the appropriate tax template based on tax type
    const taxTemplate = selectedRule.taxType === 'Sales'
      ? selectedRule.salesTaxTemplate
      : selectedRule.purchaseTaxTemplate;

    return {
      taxTemplate: taxTemplate || null,
      taxType: selectedRule.taxType,
    };
  }

  /**
   * Replicate Frappe's apply_tax_rule()
   * Applies tax rule to a transaction
   */
  async applyTaxRule(
    postingDate: string,
    args: TaxRuleMatchArgs,
    companyId: string
  ): Promise<string | null> {
    const result = await this.getApplicableTaxRule(postingDate, args, companyId);
    return result?.taxTemplate || null;
  }
}

export const taxRuleBusinessLogic = new TaxRuleBusinessLogic();

