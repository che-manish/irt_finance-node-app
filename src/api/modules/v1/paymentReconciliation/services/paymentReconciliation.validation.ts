import { CreatePaymentReconciliationDto, UpdatePaymentReconciliationDto } from '../types/paymentReconciliation.types';
import { UnprocessableEntityError, NotFoundError } from '../../../../../shared/utils/errors';
import { accounts } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

interface AccountDetails {
  id: string;
  companyId: string;
  isActive: boolean;
}


export class PaymentReconciliationValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validatePaymentReconciliation(
    data: CreatePaymentReconciliationDto | UpdatePaymentReconciliationDto,
    _paymentReconciliationId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    await this.validateReceivablePayableAccount(data);
    await this.validateBankCashAccount(data);
    // check_mandatory_to_fetch() - handled in service layer
    // validate_allocation() - handled in service layer
  }

  /**
   * Replicate Frappe's validate_receivable_payable_account()
   */
  private async validateReceivablePayableAccount(
    data: CreatePaymentReconciliationDto | UpdatePaymentReconciliationDto
  ): Promise<void> {
    if (!data.receivablePayableAccountId) {
      return;
    }

    const account = await this.getAccountDetails(data.receivablePayableAccountId);
    if (!account) {
      throw new NotFoundError(`Receivable/Payable Account ${data.receivablePayableAccountId} not found`);
    }

    if (!account.isActive) {
      throw new UnprocessableEntityError(`Receivable/Payable Account ${data.receivablePayableAccountId} is inactive`);
    }

    // Validate account belongs to company
    if (data.companyId && account.companyId !== data.companyId) {
      throw new UnprocessableEntityError(
        `Receivable/Payable Account ${data.receivablePayableAccountId} doesn't belong to company ${data.companyId}`
      );
    }
  }

  /**
   * Replicate Frappe's validate_bank_cash_account()
   */
  private async validateBankCashAccount(
    data: CreatePaymentReconciliationDto | UpdatePaymentReconciliationDto
  ): Promise<void> {
    if (!data.bankCashAccountId) {
      return;
    }

    const account = await this.getAccountDetails(data.bankCashAccountId);
    if (!account) {
      throw new NotFoundError(`Bank/Cash Account ${data.bankCashAccountId} not found`);
    }

    if (!account.isActive) {
      throw new UnprocessableEntityError(`Bank/Cash Account ${data.bankCashAccountId} is inactive`);
    }

    // Validate account belongs to company
    if (data.companyId && account.companyId !== data.companyId) {
      throw new UnprocessableEntityError(
        `Bank/Cash Account ${data.bankCashAccountId} doesn't belong to company ${data.companyId}`
      );
    }
  }

  /**
   * Validate default advance account
   */
  async validateDefaultAdvanceAccount(
    data: CreatePaymentReconciliationDto | UpdatePaymentReconciliationDto
  ): Promise<void> {
    if (!data.defaultAdvanceAccountId) {
      return;
    }

    const account = await this.getAccountDetails(data.defaultAdvanceAccountId);
    if (!account) {
      throw new NotFoundError(`Default Advance Account ${data.defaultAdvanceAccountId} not found`);
    }

    if (!account.isActive) {
      throw new UnprocessableEntityError(`Default Advance Account ${data.defaultAdvanceAccountId} is inactive`);
    }

    // Validate account belongs to company
    if (data.companyId && account.companyId !== data.companyId) {
      throw new UnprocessableEntityError(
        `Default Advance Account ${data.defaultAdvanceAccountId} doesn't belong to company ${data.companyId}`
      );
    }
  }

  /**
   * Validate date ranges
   */
  validateDateRanges(data: CreatePaymentReconciliationDto | UpdatePaymentReconciliationDto): void {
    if (data.fromInvoiceDate && data.toInvoiceDate) {
      const fromDate = new Date(data.fromInvoiceDate);
      const toDate = new Date(data.toInvoiceDate);
      if (fromDate > toDate) {
        throw new UnprocessableEntityError('From Invoice Date must be before or equal to To Invoice Date');
      }
    }

    if (data.fromPaymentDate && data.toPaymentDate) {
      const fromDate = new Date(data.fromPaymentDate);
      const toDate = new Date(data.toPaymentDate);
      if (fromDate > toDate) {
        throw new UnprocessableEntityError('From Payment Date must be before or equal to To Payment Date');
      }
    }
  }

  /**
   * Validate amount ranges
   */
  validateAmountRanges(data: CreatePaymentReconciliationDto | UpdatePaymentReconciliationDto): void {
    if (data.minimumInvoiceAmount && data.maximumInvoiceAmount) {
      const min = typeof data.minimumInvoiceAmount === 'string' ? parseFloat(data.minimumInvoiceAmount) : data.minimumInvoiceAmount;
      const max = typeof data.maximumInvoiceAmount === 'string' ? parseFloat(data.maximumInvoiceAmount) : data.maximumInvoiceAmount;
      if (min > max) {
        throw new UnprocessableEntityError('Minimum Invoice Amount cannot be greater than Maximum Invoice Amount');
      }
    }

    if (data.minimumPaymentAmount && data.maximumPaymentAmount) {
      const min = typeof data.minimumPaymentAmount === 'string' ? parseFloat(data.minimumPaymentAmount) : data.minimumPaymentAmount;
      const max = typeof data.maximumPaymentAmount === 'string' ? parseFloat(data.maximumPaymentAmount) : data.maximumPaymentAmount;
      if (min > max) {
        throw new UnprocessableEntityError('Minimum Payment Amount cannot be greater than Maximum Payment Amount');
      }
    }
  }

  /**
   * Get account details
   */
  private async getAccountDetails(accountId: string): Promise<AccountDetails | null> {
    const [account] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1);

    if (!account) {
      return null;
    }

    return {
      id: account.id,
      companyId: account.companyId,
      isActive: account.isActive,
    };
  }

}

export const paymentReconciliationValidation = new PaymentReconciliationValidation();

