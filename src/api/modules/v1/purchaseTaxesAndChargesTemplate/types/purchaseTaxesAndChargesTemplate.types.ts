import { PurchaseTaxesAndChargesTemplate, PurchaseTaxesAndCharges } from '../../../../../db/schema';

export interface CreatePurchaseTaxesAndChargesDto {
  chargeType: 'Actual' | 'On Net Total' | 'On Previous Row Amount' | 'On Previous Row Total' | 'On Item Quantity';
  rowId?: string; // Reference row number
  accountHeadId: string;
  description: string;
  rate?: string; // Decimal as string
  costCenterId?: string;
  project?: string;
  includedInPrintRate?: boolean;
  includedInPaidAmount?: boolean;
  setByItemTaxTemplate?: boolean;
  dontRecomputeTax?: boolean;
}

export interface CreatePurchaseTaxesAndChargesTemplateDto {
  title: string;
  companyId: string;
  taxCategoryId?: string;
  isDefault?: boolean;
  taxes: CreatePurchaseTaxesAndChargesDto[];
}

export interface UpdatePurchaseTaxesAndChargesTemplateDto extends Partial<Omit<CreatePurchaseTaxesAndChargesTemplateDto, 'taxes'>> {
  taxes?: CreatePurchaseTaxesAndChargesDto[];
}

export interface PurchaseTaxesAndChargesTemplateResponse extends PurchaseTaxesAndChargesTemplate {
  taxes?: PurchaseTaxesAndCharges[];
}

export interface GetPurchaseTaxesAndChargesTemplatesQuery {
  companyId?: string;
  taxCategoryId?: string;
  isDefault?: boolean;
  page?: number;
  limit?: number;
}

