import { TaxRule } from '../../../../../db/schema';

export interface CreateTaxRuleDto {
  taxType: 'Sales' | 'Purchase';
  useForShoppingCart?: boolean;
  salesTaxTemplate?: string;
  purchaseTaxTemplate?: string;
  customer?: string;
  supplier?: string;
  item?: string;
  billingCity?: string;
  billingCounty?: string;
  billingState?: string;
  billingZipcode?: string;
  billingCountry?: string;
  taxCategoryId?: string;
  customerGroup?: string;
  supplierGroup?: string;
  itemGroup?: string;
  shippingCity?: string;
  shippingCounty?: string;
  shippingState?: string;
  shippingZipcode?: string;
  shippingCountry?: string;
  fromDate?: string;
  toDate?: string;
  priority?: number;
  companyId?: string;
}

export interface UpdateTaxRuleDto extends Partial<CreateTaxRuleDto> {}

export interface TaxRuleResponse extends TaxRule {}

export interface GetTaxRulesQuery {
  taxType?: 'Sales' | 'Purchase';
  companyId?: string;
  taxCategoryId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

