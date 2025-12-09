import { CreateBankAccountDto, UpdateBankAccountDto } from '../types/bankAccount.types';
import { UnprocessableEntityError, ConflictError, NotFoundError } from '../../../../../shared/utils/errors';
import { accounts, companies, bankAccounts } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq, and, ne } from 'drizzle-orm';

export class BankAccountValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateBankAccount(
    data: CreateBankAccountDto | UpdateBankAccountDto,
    bankAccountId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    await this.validateCompany(data);
    await this.validateAccount(data, bankAccountId);
    // update_default_bank_account() - handled in service layer after save
  }

  /**
   * Replicate Frappe's validate_company()
   */
  private async validateCompany(data: CreateBankAccountDto | UpdateBankAccountDto): Promise<void> {
    if (data.isCompanyAccount && !data.companyId) {
      throw new UnprocessableEntityError('Company is mandatory for company account');
    }

    // Validate company exists if provided
    if (data.companyId) {
      const [company] = await db
        .select()
        .from(companies)
        .where(eq(companies.id, data.companyId))
        .limit(1);

      if (!company) {
        throw new NotFoundError(`Company ${data.companyId} not found`);
      }
    }
  }

  /**
   * Replicate Frappe's validate_account()
   */
  private async validateAccount(
    data: CreateBankAccountDto | UpdateBankAccountDto,
    bankAccountId?: string
  ): Promise<void> {
    if (!data.accountId) {
      return;
    }

    // Validate account exists
    const [account] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, data.accountId))
      .limit(1);

    if (!account) {
      throw new NotFoundError(`Account ${data.accountId} not found`);
    }

    if (!account.isActive) {
      throw new UnprocessableEntityError(`Account ${data.accountId} is inactive`);
    }

    // Check if account is already used by another bank account
    const conditions = [eq(bankAccounts.accountId, data.accountId)];

    if (bankAccountId) {
      conditions.push(ne(bankAccounts.id, bankAccountId));
    }

    const conflictingAccounts = await db
      .select()
      .from(bankAccounts)
      .where(and(...conditions));

    if (conflictingAccounts.length > 0) {
      throw new ConflictError(
        `Account ${data.accountId} is already used by another bank account. Use another account.`
      );
    }
  }
}

export const bankAccountValidation = new BankAccountValidation();

