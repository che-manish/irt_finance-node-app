import { PaymentReconciliation, PaymentReconciliationInvoice, PaymentReconciliationPayment, PaymentReconciliationAllocation } from '../../../../../db/schema';

export interface CreatePaymentReconciliationInvoiceDto {
  invoiceType?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  amount?: number | string;
  outstandingAmount?: number | string;
  currency?: string;
  exchangeRate?: number | string;
}

export interface CreatePaymentReconciliationPaymentDto {
  referenceType?: string;
  referenceName?: string;
  referenceRow?: string;
  postingDate?: string;
  isAdvance?: boolean;
  amount?: number | string;
  differenceAmount?: number | string;
  currency?: string;
  exchangeRate?: number | string;
  costCenterId?: string;
  remarks?: string;
}

export interface CreatePaymentReconciliationAllocationDto {
  invoiceType?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  invoiceAmount?: number | string;
  invoiceOutstandingAmount?: number | string;
  referenceType?: string;
  referenceName?: string;
  referenceRow?: string;
  allocatedAmount?: number | string;
  differenceAmount?: number | string;
  differenceAccountId?: string;
  gainLossPostingDate?: string;
  debitOrCreditNotePostingDate?: string;
  costCenterId?: string;
  remarks?: string;
}

export interface CreatePaymentReconciliationDto {
  companyId: string;
  partyType: string;
  party: string;
  receivablePayableAccountId: string;
  defaultAdvanceAccountId?: string;
  bankCashAccountId?: string;
  costCenterId?: string;
  project?: string;
  fromInvoiceDate?: string;
  toInvoiceDate?: string;
  fromPaymentDate?: string;
  toPaymentDate?: string;
  minimumInvoiceAmount?: number | string;
  maximumInvoiceAmount?: number | string;
  minimumPaymentAmount?: number | string;
  maximumPaymentAmount?: number | string;
  invoiceLimit?: number;
  paymentLimit?: number;
  remarks?: string;
  invoices?: CreatePaymentReconciliationInvoiceDto[];
  payments?: CreatePaymentReconciliationPaymentDto[];
  allocations?: CreatePaymentReconciliationAllocationDto[];
}

export interface UpdatePaymentReconciliationDto extends Partial<CreatePaymentReconciliationDto> {
  status?: 'Draft' | 'Reconciled' | 'Cancelled';
}

export interface PaymentReconciliationResponse extends Omit<PaymentReconciliation, 'minimumInvoiceAmount' | 'maximumInvoiceAmount' | 'minimumPaymentAmount' | 'maximumPaymentAmount'> {
  minimumInvoiceAmount: string;
  maximumInvoiceAmount: string;
  minimumPaymentAmount: string;
  maximumPaymentAmount: string;
  invoices?: PaymentReconciliationInvoice[];
  payments?: PaymentReconciliationPayment[];
  allocations?: PaymentReconciliationAllocation[];
}

export interface GetPaymentReconciliationsQuery {
  companyId?: string;
  partyType?: string;
  party?: string;
  receivablePayableAccountId?: string;
  status?: 'Draft' | 'Reconciled' | 'Cancelled';
  search?: string;
  page?: number;
  limit?: number;
}

