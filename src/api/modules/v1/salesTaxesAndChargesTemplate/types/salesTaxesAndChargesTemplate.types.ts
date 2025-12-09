import { SalesTaxesAndChargesTemplate, SalesTaxesAndCharges } from '../../../../../db/schema';

export interface CreateSalesTaxesAndChargesDto {
  chargeType: 'Actual' | 'On Net Total' | 'On Previous Row Amount' | 'On Previous Row Total' | 'On Item Quantity';
  rowId?: string; // Reference row number
  accountHeadId: string;
  description: string;
  rate?: string; // Decimal as string
  costCenterId?: string;
  project?: string;
  includedInPrintRate?: boolean;
  includedInPaidAmount?: boolean;
}

export interface CreateSalesTaxesAndChargesTemplateDto {
  title: string;
  companyId: string;
  taxCategoryId?: string;
  isDefault?: boolean;
  taxes: CreateSalesTaxesAndChargesDto[];
}

export interface UpdateSalesTaxesAndChargesTemplateDto extends Partial<Omit<CreateSalesTaxesAndChargesTemplateDto, 'taxes'>> {
  taxes?: CreateSalesTaxesAndChargesDto[];
}

export interface SalesTaxesAndChargesTemplateResponse extends SalesTaxesAndChargesTemplate {
  taxes?: SalesTaxesAndCharges[];
}

export interface GetSalesTaxesAndChargesTemplatesQuery {
  companyId?: string;
  taxCategoryId?: string;
  isDefault?: boolean;
  page?: number;
  limit?: number;
}

