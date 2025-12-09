import { CreateBankReconciliationDto, UpdateBankReconciliationDto } from '../types/bankReconciliation.types';
import { UnprocessableEntityError, NotFoundError } from '../../../../../shared/utils/errors';
import { companies, bankAccounts, accounts } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';
import { balanceService } from '../../../../../core/services/balance.service';

interface BankAccountDetails {
  id: string;
  companyId: string;
  accountId: string | null;
  isActive: boolean;
}

interface AccountDetails {
  id: string;
  companyId: string;
  accountCurrency: string | null;
  isActive: boolean;
}

interface CompanyDetails {
  id: string;
  defaultCurrency: string | null;
}

export class BankReconciliationValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's bank reconciliation validation
   */
  async validateBankReconciliation(
    data: CreateBankReconciliationDto | UpdateBankReconciliationDto,
    _bankReconciliationId?: string
  ): Promise<void> {
    // Replicate Frappe's validation order
    await this.validateDates(data);
    
    if (data.companyId) {
      await this.validateCompany(data.companyId);
    }

    if (data.bankAccountId && data.companyId) {
      await this.validateBankAccount(data.bankAccountId, data.companyId);
    }

    if (data.accountId && data.companyId) {
      await this.validateAccount(data.accountId, data.companyId);
    }

    // Validate bank account and account match
    if (data.bankAccountId && data.accountId) {
      await this.validateBankAccountMatchesAccount(data.bankAccountId, data.accountId);
    }

    // Validate currency if provided
    if (data.accountId && data.accountCurrency) {
      await this.validateAccountCurrency(data.accountId, data.accountCurrency);
    }

    // Validate reference dates if filter by reference date is enabled
    if (data.filterByReferenceDate) {
      this.validateReferenceDates(data);
    }
  }

  /**
   * Replicate Frappe's date validation
   */
  private async validateDates(data: CreateBankReconciliationDto | UpdateBankReconciliationDto): Promise<void> {
    if (data.fromDate && data.toDate) {
      const fromDate = new Date(data.fromDate);
      const toDate = new Date(data.toDate);

      if (fromDate >= toDate) {
        throw new UnprocessableEntityError('From Date must be before To Date');
      }
    }
  }

  /**
   * Validate company exists
   */
  private async validateCompany(companyId: string): Promise<CompanyDetails> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (!company) {
      throw new NotFoundError(`Company ${companyId} not found`);
    }

    return {
      id: company.id,
      defaultCurrency: company.defaultCurrency,
    };
  }

  /**
   * Replicate Frappe's bank account validation
   */
  private async validateBankAccount(bankAccountId: string, companyId: string): Promise<BankAccountDetails> {
    const [bankAccount] = await db
      .select()
      .from(bankAccounts)
      .where(eq(bankAccounts.id, bankAccountId))
      .limit(1);

    if (!bankAccount) {
      throw new NotFoundError(`Bank Account ${bankAccountId} not found`);
    }

    if (!bankAccount.isActive) {
      throw new UnprocessableEntityError(`Bank Account ${bankAccountId} is inactive`);
    }

    // Validate bank account belongs to company
    if (bankAccount.companyId !== companyId) {
      throw new UnprocessableEntityError(
        `Bank Account ${bankAccountId} does not belong to company ${companyId}`
      );
    }

    return {
      id: bankAccount.id,
      companyId: bankAccount.companyId,
      accountId: bankAccount.accountId,
      isActive: bankAccount.isActive,
    };
  }

  /**
   * Replicate Frappe's account validation
   */
  private async validateAccount(accountId: string, companyId: string): Promise<AccountDetails> {
    const [account] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1);

    if (!account) {
      throw new NotFoundError(`Account ${accountId} not found`);
    }

    if (!account.isActive) {
      throw new UnprocessableEntityError(`Account ${accountId} is inactive`);
    }

    // Validate account belongs to company
    if (account.companyId !== companyId) {
      throw new UnprocessableEntityError(
        `Account ${accountId} does not belong to company ${companyId}`
      );
    }

    return {
      id: account.id,
      companyId: account.companyId,
      accountCurrency: account.accountCurrency,
      isActive: account.isActive,
    };
  }

  /**
   * Validate that bank account's linked account matches the provided account
   * Replicates Frappe's validation that bank account.account should match accountId
   */
  private async validateBankAccountMatchesAccount(bankAccountId: string, accountId: string): Promise<void> {
    const [bankAccount] = await db
      .select()
      .from(bankAccounts)
      .where(eq(bankAccounts.id, bankAccountId))
      .limit(1);

    if (bankAccount && bankAccount.accountId && bankAccount.accountId !== accountId) {
      throw new UnprocessableEntityError(
        `Bank Account's linked account (${bankAccount.accountId}) does not match the provided account (${accountId})`
      );
    }
  }

  /**
   * Validate account currency matches provided currency
   */
  private async validateAccountCurrency(accountId: string, accountCurrency: string): Promise<void> {
    const [account] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1);

    if (account && account.accountCurrency && account.accountCurrency !== accountCurrency) {
      throw new UnprocessableEntityError(
        `Account currency (${account.accountCurrency}) does not match provided currency (${accountCurrency})`
      );
    }
  }

  /**
   * Replicate Frappe's reference date validation
   */
  private validateReferenceDates(data: CreateBankReconciliationDto | UpdateBankReconciliationDto): void {
    if (!data.fromReferenceDate || !data.toReferenceDate) {
      throw new UnprocessableEntityError(
        'From Reference Date and To Reference Date are required when Filter By Reference Date is enabled'
      );
    }

    const fromRefDate = new Date(data.fromReferenceDate);
    const toRefDate = new Date(data.toReferenceDate);

    if (fromRefDate >= toRefDate) {
      throw new UnprocessableEntityError('From Reference Date must be before To Reference Date');
    }
  }

  /**
   * Get account opening balance for bank reconciliation
   * Replicates Frappe's get_account_balance() function
   * Returns account balance till the day before fromDate
   */
  async getAccountOpeningBalance(
    accountId: string,
    fromDate: string,
    companyId: string
  ): Promise<string> {
    // Calculate balance till the day before fromDate (as per Frappe logic)
    const tillDate = new Date(fromDate);
    tillDate.setDate(tillDate.getDate() - 1);

    const balance = await balanceService.getAccountBalance(
      accountId,
      tillDate,
      companyId
    );

    return String(parseFloat(balance.toFixed(2)));
  }
}

export const bankReconciliationValidation = new BankReconciliationValidation();

