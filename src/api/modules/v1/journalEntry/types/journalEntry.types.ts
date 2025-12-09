import { JournalEntryAccount } from '../../../../../db/schema';

export interface JournalEntryAccountDto {
  accountId: string;
  partyType?: string;
  party?: string;
  costCenterId?: string;
  project?: string;
  debit?: number;
  credit?: number;
  debitInAccountCurrency?: number;
  creditInAccountCurrency?: number;
  accountCurrency?: string;
  exchangeRate?: number;
  referenceType?: string;
  referenceName?: string;
  referenceDueDate?: string;
  referenceDetailNo?: string;
  userRemark?: string;
  againstAccount?: string; // Set by business logic
}

export interface CreateJournalEntryDto {
  namingSeries?: string;
  title?: string;
  voucherType: 'Journal Entry' | 'Inter Company Journal Entry' | 'Bank Entry' | 'Cash Entry' | 'Credit Card Entry' | 'Debit Note' | 'Credit Note' | 'Contra Entry' | 'Opening Entry' | 'Depreciation Entry';
  companyId: string;
  postingDate: string; // ISO date string
  financeBook?: string;
  isSystemGenerated?: boolean;
  reversalOf?: string;
  multiCurrency?: boolean;
  totalAmountCurrency?: string;
  totalAmount?: number;
  userRemark?: string;
  remark?: string;
  chequeNo?: string;
  chequeDate?: string;
  clearanceDate?: string;
  billNo?: string;
  billDate?: string;
  dueDate?: string;
  isOpening?: boolean;
  accounts: JournalEntryAccountDto[];
}

export interface UpdateJournalEntryDto extends Partial<CreateJournalEntryDto> {
  accounts?: JournalEntryAccountDto[];
  totalDebit?: number;
  totalCredit?: number;
  difference?: number;
}

export interface JournalEntryResponse {
  id: string;
  namingSeries: string | null;
  title: string | null;
  voucherType: string;
  companyId: string;
  postingDate: string | Date;
  financeBook: string | null;
  isSystemGenerated: boolean | null;
  reversalOf: string | null;
  totalDebit: number;
  totalCredit: number;
  difference: number;
  multiCurrency: boolean | null;
  totalAmountCurrency: string | null;
  totalAmount: string | null;
  userRemark: string | null;
  remark: string | null;
  chequeNo: string | null;
  chequeDate: string | Date | null;
  clearanceDate: string | Date | null;
  billNo: string | null;
  billDate: string | Date | null;
  dueDate: string | Date | null;
  isOpening: boolean | null;
  status: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string | null;
  updatedBy: string | null;
  accounts?: JournalEntryAccount[];
}

export interface SubmitJournalEntryDto {
  submit?: boolean;
}

