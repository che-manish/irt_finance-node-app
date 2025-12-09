import { SalesInvoice, SalesInvoiceItem } from '../../../../../db/schema';

export interface CreateSalesInvoiceItemDto {
  itemCode: string;
  itemName?: string;
  description?: string;
  qty: number;
  uom?: string;
  rate: number;
  discountPercentage?: number;
  discountAmount?: number;
  incomeAccount?: string;
  costCenterId?: string;
  project?: string;
  salesOrder?: string;
  salesOrderItem?: string;
  deliveryNote?: string;
  deliveryNoteItem?: string;
  warehouse?: string;
}

export interface CreateSalesInvoiceDto {
  namingSeries?: string;
  customer: string;
  customerName?: string;
  companyId: string;
  postingDate: string;
  dueDate?: string;
  currency?: string;
  conversionRate?: number;
  debitTo?: string;
  partyAccountCurrency?: string;
  discountAmount?: number;
  costCenterId?: string;
  project?: string;
  salesOrder?: string;
  deliveryNote?: string;
  isReturn?: boolean;
  returnAgainst?: string;
  isOpening?: boolean;
  remarks?: string;
  items: CreateSalesInvoiceItemDto[];
}

export interface UpdateSalesInvoiceDto extends Partial<CreateSalesInvoiceDto> {
  items?: CreateSalesInvoiceItemDto[];
}

export interface SalesInvoiceResponse extends SalesInvoice {
  items?: SalesInvoiceItem[];
}

