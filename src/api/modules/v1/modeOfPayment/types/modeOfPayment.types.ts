import { ModeOfPayment, ModeOfPaymentAccount } from '../../../../../db/schema';

export interface CreateModeOfPaymentAccountDto {
  companyId: string;
  defaultAccountId: string;
}

export interface CreateModeOfPaymentDto {
  modeOfPayment: string;
  enabled?: boolean;
  type?: 'Cash' | 'Bank' | 'General' | 'Phone';
  accounts?: CreateModeOfPaymentAccountDto[];
}

export interface UpdateModeOfPaymentDto extends Partial<CreateModeOfPaymentDto> {}

export interface ModeOfPaymentResponse extends ModeOfPayment {
  accounts?: ModeOfPaymentAccount[];
}

export interface GetModeOfPaymentsQuery {
  search?: string;
  type?: 'Cash' | 'Bank' | 'General' | 'Phone';
  enabled?: boolean;
  page?: number;
  limit?: number;
}

