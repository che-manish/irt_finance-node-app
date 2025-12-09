import { PurchaseInvoice, PurchaseInvoiceItem } from '../../../../../db/schema';

export interface CreatePurchaseInvoiceItemDto {
  itemCode: string;
  itemName?: string;
  description?: string;
  qty: number;
  uom?: string;
  rate: number;
  discountPercentage?: number;
  discountAmount?: number;
  expenseAccount?: string;
  costCenterId?: string;
  project?: string;
  purchaseOrder?: string;
  purchaseOrderItem?: string;
  purchaseReceipt?: string;
  purchaseReceiptItem?: string;
  warehouse?: string;
}

export interface CreatePurchaseInvoiceDto {
  namingSeries?: string;
  supplier: string;
  supplierName?: string;
  companyId: string;
  postingDate: string;
  dueDate?: string;
  billNo?: string;
  billDate?: string;
  currency?: string;
  conversionRate?: number;
  creditTo?: string;
  partyAccountCurrency?: string;
  discountAmount?: number;
  costCenterId?: string;
  project?: string;
  purchaseOrder?: string;
  purchaseReceipt?: string;
  isReturn?: boolean;
  returnAgainst?: string;
  isOpening?: boolean;
  remarks?: string;
  items: CreatePurchaseInvoiceItemDto[];
}

export interface UpdatePurchaseInvoiceDto extends Partial<CreatePurchaseInvoiceDto> {
  items?: CreatePurchaseInvoiceItemDto[];
}

export interface PurchaseInvoiceResponse extends PurchaseInvoice {
  items?: PurchaseInvoiceItem[];
}

