import { PaymentEntry, PaymentEntryReference } from '../../../../../db/schema';

export interface CreatePaymentEntryReferenceDto {
  referenceDoctype: string;
  referenceName: string;
  dueDate?: string;
  billNo?: string;
  totalAmount?: number;
  outstandingAmount?: number;
  allocatedAmount: number;
  exchangeRate?: number;
  exchangeGainLoss?: number;
  accountId?: string;
  accountType?: string;
  paymentTerm?: string;
  paymentRequest?: string;
  advanceVoucherType?: string;
  advanceVoucherNo?: string;
}

export interface CreatePaymentEntryDto {
  namingSeries?: string;
  paymentType: 'Pay' | 'Receive' | 'Internal Transfer';
  companyId: string;
  postingDate: string;
  referenceDate?: string;
  referenceNo?: string;
  clearanceDate?: string;
  partyType?: string;
  party?: string;
  partyName?: string;
  modeOfPayment?: string;
  bankAccount?: string;
  partyBankAccount?: string;
  paidFrom?: string;
  paidFromAccountType?: string;
  paidFromAccountCurrency?: string;
  paidTo?: string;
  paidToAccountType?: string;
  paidToAccountCurrency?: string;
  paidAmount?: number;
  receivedAmount?: number;
  sourceExchangeRate?: number;
  targetExchangeRate?: number;
  costCenterId?: string;
  project?: string;
  remarks?: string;
  isOpening?: boolean;
  references?: CreatePaymentEntryReferenceDto[];
}

export interface UpdatePaymentEntryDto extends Partial<CreatePaymentEntryDto> {
  references?: CreatePaymentEntryReferenceDto[];
}

export interface PaymentEntryResponse extends PaymentEntry {
  references?: PaymentEntryReference[];
}

