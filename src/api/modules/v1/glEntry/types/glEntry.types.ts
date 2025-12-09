import { GLEntry } from '../../../../../db/schema';

export interface CreateGLEntryDto {
  companyId: string;
  postingDate: string; // ISO date string
  accountId: string;
  partyType?: string;
  party?: string;
  costCenterId?: string;
  project?: string;
  fiscalYear?: string;
  voucherType: string;
  voucherNo: string;
  againstVoucherType?: string;
  againstVoucher?: string;
  accountCurrency?: string;
  debit: string | number;
  credit: string | number;
  debitInAccountCurrency?: string | number;
  creditInAccountCurrency?: string | number;
  against?: string;
  remarks?: string;
  isOpening?: string;
}

export interface UpdateGLEntryDto extends Partial<CreateGLEntryDto> {}

export interface GLEntryResponse extends GLEntry {}

export interface GetGLEntriesQuery {
  companyId?: string;
  accountId?: string;
  voucherType?: string;
  voucherNo?: string;
  fromDate?: string;
  toDate?: string;
  isCancelled?: boolean;
  page?: number;
  limit?: number;
}

