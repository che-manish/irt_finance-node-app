import { PaymentTerm } from '../../../../../db/schema';

export interface CreatePaymentTermDto {
  paymentTermName: string;
  invoicePortion: number | string;
  modeOfPayment?: string;
  dueDateBasedOn: 'Day(s) after invoice date' | 'Day(s) after the end of the invoice month' | 'Month(s) after the end of the invoice month';
  creditDays?: number;
  creditMonths?: number;
  discountType?: 'Percentage' | 'Amount';
  discount?: number | string;
  discountValidityBasedOn?: 'Day(s) after invoice date' | 'Day(s) after the end of the invoice month' | 'Month(s) after the end of the invoice month';
  discountValidity?: number;
  description?: string;
}

export interface UpdatePaymentTermDto extends Partial<CreatePaymentTermDto> {}

export interface PaymentTermResponse extends Omit<PaymentTerm, 'invoicePortion' | 'discount'> {
  invoicePortion: string;
  discount: string | null;
}

export interface GetPaymentTermsQuery {
  search?: string;
  dueDateBasedOn?: 'Day(s) after invoice date' | 'Day(s) after the end of the invoice month' | 'Month(s) after the end of the invoice month';
  discountType?: 'Percentage' | 'Amount';
  modeOfPayment?: string;
  page?: number;
  limit?: number;
}

