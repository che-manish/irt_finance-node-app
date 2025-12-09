import { CreateAccountDto, UpdateAccountDto } from '../types/account.types';
import { UnprocessableEntityError, ConflictError, NotFoundError } from '../../../../../shared/utils/errors';
import { accounts as accountsTable, companies } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq, and, ne } from 'drizzle-orm';
import { accountRepository } from '../repositories/account.repository';
import { balanceService } from '../../../../../core/services/balance.service';

interface AccountDetails {
  id: string;
  accountName: string;
  isGroup: boolean;
  companyId: string;
  rootType: string | null;
  reportType: string | null;
  accountType: string | null;
  accountCurrency: string | null;
  parentAccountId: string | null;
  isActive: boolean;
}

interface CompanyDetails {
  id: string;
  defaultCurrency: string | null;
}

export class AccountValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateAccount(
    data: CreateAccountDto | UpdateAccountDto,
    accountId?: string,
    existingAccount?: AccountDetails
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    if (data.parentAccountId) {
      await this.validateParent(data.parentAccountId, data.companyId!, accountId);
    }
    
    if (data.parentAccountId && data.accountType) {
      await this.validateParentChildAccountType(data.parentAccountId, data.accountType);
    }
    
    await this.validateRootDetails(accountId || '', data.parentAccountId || null);
    
    if (data.accountNumber) {
      await this.validateAccountNumber(data.accountNumber, data.companyId!, accountId);
    }
    
    if (existingAccount && data.isActive !== undefined && data.isActive !== existingAccount.isActive) {
      await this.validateDisabled(data, accountId!, existingAccount);
    }
    
    if (existingAccount && data.isGroup !== undefined && data.isGroup !== existingAccount.isGroup) {
      await this.validateGroupOrLedger(data, accountId!, existingAccount);
    }
    
    // Set root and report type from parent if not provided
    if (data.parentAccountId) {
      await this.setRootAndReportTypeFromParent(data, (await this.getCompanyDetails(data.companyId!)).defaultCurrency || 'USD');
    } else {
      // Root account must be a group
      if (!data.isGroup) {
        throw new UnprocessableEntityError('The root account must be a group');
      }
    }
    
    this.validateMandatory(data);
    
    // validate_frozen_accounts_modifier - skipped as freeze_account field not in schema yet
    
    if (data.balanceMustBe && accountId) {
      await this.validateBalanceMustBeDebitOrCredit(accountId, data.balanceMustBe);
    }
    
    await this.validateAccountCurrency(data, (await this.getCompanyDetails(data.companyId!)).defaultCurrency || 'USD', accountId, data.companyId!);
    
    // validate_root_company_and_sync_account_to_children - skipped as child company sync not implemented
    
    if (existingAccount && data.accountType && existingAccount.accountType !== data.accountType) {
      await this.validateReceivablePayableAccountType(
        accountId!,
        existingAccount.accountType,
        data.accountType
      );
    }
  }

  /**
   * Validate mandatory fields
   */
  private validateMandatory(data: CreateAccountDto | UpdateAccountDto): void {
    if (!data.rootType && !data.parentAccountId) {
      throw new UnprocessableEntityError('Root Type is mandatory');
    }

    // Report type will be set from parent or derived from root type
    // So we don't need to validate it here
  }

  /**
   * Set root and report type from parent account
   */
  private async setRootAndReportTypeFromParent(
    data: CreateAccountDto | UpdateAccountDto,
    _defaultCurrency: string
  ): Promise<void> {
    if (!data.parentAccountId) return;

    const parent = await accountRepository.findById(data.parentAccountId, true);
    if (!parent) {
      throw new NotFoundError('Parent account not found');
    }

    // Inherit root type and report type from parent
    if (!data.rootType && parent.rootType) {
      (data as any).rootType = parent.rootType;
    }

    if (!data.reportType && parent.reportType) {
      (data as any).reportType = parent.reportType;
    }

    // Set report type based on root type if not set
    if (data.rootType && !data.reportType) {
      if (['Asset', 'Liability', 'Equity'].includes(data.rootType)) {
        (data as any).reportType = 'Balance Sheet';
      } else {
        (data as any).reportType = 'Profit and Loss';
      }
    }
  }

  /**
   * Validate parent account
   */
  private async validateParent(
    parentAccountId: string,
    companyId: string,
    currentAccountId?: string
  ): Promise<void> {
    const parent = await accountRepository.findById(parentAccountId, true);
    
    if (!parent) {
      throw new NotFoundError(`Parent account ${parentAccountId} does not exist`);
    }

    // Cannot be own parent
    if (currentAccountId && parentAccountId === currentAccountId) {
      throw new UnprocessableEntityError('Account cannot be its own parent');
    }

    // Parent must be a group account
    if (!parent.isGroup) {
      throw new UnprocessableEntityError('Parent account must be a group account');
    }

    // Parent must belong to same company
    if (parent.companyId !== companyId) {
      throw new UnprocessableEntityError(
        `Parent account does not belong to company: ${companyId}`
      );
    }
  }

  /**
   * Validate parent-child account type
   */
  private async validateParentChildAccountType(
    parentAccountId: string,
    accountType: string
  ): Promise<void> {
    const restrictedTypes = [
      'Direct Income',
      'Indirect Income',
      'Current Asset',
      'Current Liability',
      'Direct Expense',
      'Indirect Expense',
    ];

    if (!restrictedTypes.includes(accountType)) {
      return;
    }

    const parent = await accountRepository.findById(parentAccountId, true);
    if (!parent) {
      return;
    }

    // Only parent can be of these types
    if (parent.accountType === accountType) {
      throw new UnprocessableEntityError(`Only Parent can be of type ${accountType}`);
    }
  }

  /**
   * Validate account number uniqueness
   */
  private async validateAccountNumber(
    accountNumber: string,
    companyId: string,
    excludeAccountId?: string
  ): Promise<void> {
    const conditions = [
      eq(accountsTable.accountNumber, accountNumber),
      eq(accountsTable.companyId, companyId),
    ];

    if (excludeAccountId) {
      conditions.push(ne(accountsTable.id, excludeAccountId));
    }

    const existing = await db
      .select()
      .from(accountsTable)
      .where(and(...conditions))
      .limit(1);

    if (existing[0]) {
      throw new ConflictError(
        `Account Number ${accountNumber} already used in account ${existing[0].accountName}`
      );
    }
  }

  /**
   * Validate account currency
   */
  private async validateAccountCurrency(
    data: CreateAccountDto | UpdateAccountDto,
    defaultCurrency: string,
    accountId: string | undefined,
    _companyId: string
  ): Promise<void> {
    // Set default currency if not provided
    if (!data.accountCurrency) {
      (data as any).accountCurrency = defaultCurrency;
    }

    // If account has GL entries, currency cannot be changed
    if (accountId && data.accountCurrency) {
      const hasGLEntries = await accountRepository.checkIfAccountHasTransactions(accountId);
      if (hasGLEntries) {
        // Check if currency is being changed
        const existing = await accountRepository.findById(accountId, true);
        if (existing && existing.accountCurrency && existing.accountCurrency !== data.accountCurrency) {
          throw new UnprocessableEntityError(
            'Currency cannot be changed after making entries using some other currency'
          );
        }
      }
    }
  }


  /**
   * Validate default accounts in company
   */
  private async validateDefaultAccountsInCompany(
    _accountId: string,
    _companyId: string
  ): Promise<void> {
    // In real implementation, check if account is set as default in Company
    // For now, we'll skip this as it requires Company schema to have default account fields
    // This would check fields like:
    // - default_bank_account
    // - default_cash_account
    // - default_receivable_account
    // - default_payable_account
    // etc.
  }

  /**
   * Replicate Frappe's validate_disabled() - now validates isActive
   */
  private async validateDisabled(
    data: CreateAccountDto | UpdateAccountDto,
    accountId: string,
    existingAccount: AccountDetails
  ): Promise<void> {
    if (data.isActive === false && data.isActive !== existingAccount.isActive) {
      await this.validateDefaultAccountsInCompany(accountId, data.companyId || existingAccount.companyId);
    }
  }

  /**
   * Replicate Frappe's validate_group_or_ledger()
   */
  private async validateGroupOrLedger(
    data: CreateAccountDto | UpdateAccountDto,
    accountId: string,
    existingAccount: AccountDetails
  ): Promise<void> {
    if (data.isGroup === undefined || data.isGroup === existingAccount.isGroup) {
      return;
    }

    const hasTransactions = await accountRepository.checkIfAccountHasTransactions(accountId);

    if (data.isGroup) {
      // Converting to group
      if (existingAccount.accountType) {
        throw new UnprocessableEntityError('Cannot convert to Group because Account Type is selected');
      }
      await this.validateDefaultAccountsInCompany(accountId, existingAccount.companyId);
    } else {
      // Converting to ledger
      if (hasTransactions) {
        throw new UnprocessableEntityError('Account with existing transaction cannot be converted to ledger');
      }

      // Check if account has children
      const children = await accountRepository.findByParentId(accountId, true);
      if (children.length > 0) {
        throw new UnprocessableEntityError('Account with child nodes cannot be set as ledger');
      }
    }
  }

  /**
   * Replicate Frappe's validate_balance_must_be_debit_or_credit()
   */
  private async validateBalanceMustBeDebitOrCredit(
    accountId: string,
    balanceMustBe: string
  ): Promise<void> {
    if (balanceMustBe !== 'Debit' && balanceMustBe !== 'Credit') {
      return;
    }
    const balance = await balanceService.getAccountBalance(accountId);

    if (balance > 0 && balanceMustBe === 'Credit') {
      throw new UnprocessableEntityError(
        'Account balance already in Debit, you are not allowed to set \'Balance Must Be\' as \'Credit\''
      );
    }

    if (balance < 0 && balanceMustBe === 'Debit') {
      throw new UnprocessableEntityError(
        'Account balance already in Credit, you are not allowed to set \'Balance Must Be\' as \'Debit\''
      );
    }
  }

  /**
   * Replicate Frappe's validate_receivable_payable_account_type()
   */
  private async validateReceivablePayableAccountType(
    accountId: string,
    oldAccountType: string | null,
    newAccountType: string
  ): Promise<void> {
    const receivablePayableTypes = ['Receivable', 'Payable'];

    if (!oldAccountType || !receivablePayableTypes.includes(oldAccountType)) {
      return;
    }

    if (oldAccountType === newAccountType) {
      return;
    }

    // Check if account has GL entries
    const hasGLEntries = await accountRepository.checkIfAccountHasTransactions(accountId);
    if (hasGLEntries) {
      // In Frappe, this shows a warning but allows the change
      // We'll allow it but could log a warning
      console.warn(
        `Changing account type from ${oldAccountType} to ${newAccountType} when account has transactions may cause incorrect reports`
      );
    }
  }

  /**
   * Validate root details
   */
  async validateRootDetails(accountId: string, parentAccountId: string | null): Promise<void> {
    const existing = await accountRepository.findById(accountId, true);
    if (!existing) {
      return;
    }

    // If account was root (no parent) and now has parent, that's allowed
    // But if account was not root and we're trying to make it root, validate
    if (!existing.parentAccountId && parentAccountId === null) {
      // Already root, validate it's a group
      if (!existing.isGroup) {
        throw new UnprocessableEntityError('The root account must be a group');
      }
    }
  }

  /**
   * Get company details
   */
  private async getCompanyDetails(companyId: string): Promise<CompanyDetails> {
    const result = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (!result[0]) {
      throw new NotFoundError(`Company ${companyId} not found`);
    }

    return {
      id: result[0].id,
      defaultCurrency: result[0].defaultCurrency || 'USD',
    };
  }
}

export const accountValidation = new AccountValidation();

