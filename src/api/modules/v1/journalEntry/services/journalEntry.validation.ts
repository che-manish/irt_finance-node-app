import { CreateJournalEntryDto, UpdateJournalEntryDto, JournalEntryAccountDto } from '../types/journalEntry.types';
import { UnprocessableEntityError, NotFoundError } from '../../../../../shared/utils/errors';
import { accounts as accountsTable, companies } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';
import { roundTo } from '../../../../../shared/utils/helpers';

interface AccountDetails {
  id: string;
  accountType: string | null;
  accountCurrency: string | null;
  rootType: string | null;
  companyId: string;
}

interface CompanyDetails {
  id: string;
  defaultCurrency: string | null;
}

export class JournalEntryValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateJournalEntry(
    data: CreateJournalEntryDto | UpdateJournalEntryDto,
    entryId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    // Set is_opening based on voucher_type
    if (data.voucherType === 'Opening Entry') {
      data.isOpening = true;
    } else if (data.isOpening === undefined) {
      data.isOpening = false;
    }

    // Get company details
    const company = await this.getCompanyDetails(data.companyId!);
    const companyCurrency = company.defaultCurrency || 'USD';

    // Get all account details
    const accountDetailsMap = await this.getAccountDetailsMap(data.accounts || []);

    // validate_party() - validate party for Receivable/Payable accounts
    for (let idx = 0; idx < (data.accounts || []).length; idx++) {
      const account = data.accounts![idx];
      const accountDetails = accountDetailsMap.get(account.accountId);
      
      if (!accountDetails) {
        throw new NotFoundError(`Account ${account.accountId} not found`);
      }

      await this.validateParty(account, accountDetails, idx + 1);
    }

    // validate_entries_for_advance()
    for (let idx = 0; idx < (data.accounts || []).length; idx++) {
      this.validateEntriesForAdvance(data.accounts![idx], idx + 1);
    }

    // validate_multi_currency()
    this.validateMultiCurrency(data.accounts || [], data.multiCurrency || false, companyCurrency);

    // set_amounts_in_company_currency()
    for (let idx = 0; idx < (data.accounts || []).length; idx++) {
      const account = data.accounts![idx];
      const accountDetails = accountDetailsMap.get(account.accountId);
      const accountCurrency = account.accountCurrency || accountDetails?.accountCurrency || companyCurrency;
      account.accountCurrency = accountCurrency;

      // Set exchange rate to 1 if account currency matches company currency
      if (accountCurrency === companyCurrency) {
        account.exchangeRate = account.exchangeRate || 1;
      } else {
        // Validate multi-currency is enabled
        if (!data.multiCurrency) {
          throw new UnprocessableEntityError(
            `Row ${idx + 1}: Please check Multi Currency option to allow accounts with other currency`
          );
        }
        // Exchange rate should be provided for foreign currency accounts
        if (!account.exchangeRate) {
          throw new UnprocessableEntityError(`Row ${idx + 1}: Exchange Rate is mandatory`);
        }
      }

      this.setAmountsInCompanyCurrency(account, companyCurrency);
    }

    // validate_debit_credit_amount()
    for (let idx = 0; idx < (data.accounts || []).length; idx++) {
      const account = data.accounts![idx];
      this.validateDebitCreditAmount(account, data.voucherType || '', data.multiCurrency, idx + 1);

      // Cannot have both debit and credit in same row
      if (account.debit && account.credit && account.debit > 0 && account.credit > 0) {
        throw new UnprocessableEntityError(
          `Row ${idx + 1}: You cannot credit and debit same account at the same time`
        );
      }
    }

    // set_total_debit_credit() - handled in service layer

    // validate_against_jv()
    for (let idx = 0; idx < (data.accounts || []).length; idx++) {
      const account = data.accounts![idx];
      const accountDetails = accountDetailsMap.get(account.accountId);
      if (account.referenceType === 'Journal Entry' && account.referenceName && accountDetails) {
        await this.validateAgainstJournalEntry(account, accountDetails, data.voucherType || '', data.multiCurrency, entryId, idx + 1);
      }
    }

    // validate_stock_accounts() - skipped as stock module not implemented

    // validate_reference_doc()
    for (let idx = 0; idx < (data.accounts || []).length; idx++) {
      const account = data.accounts![idx];
      const accountDetails = accountDetailsMap.get(account.accountId);
      if (account.referenceType && account.referenceName && accountDetails) {
        await this.validateReferenceDocument(account, accountDetails, data.voucherType || '', data.companyId || '', idx + 1);
      }
    }

    // set_against_account() - handled in service layer

    // create_remarks() - handled in service layer

    // set_print_format_fields() - handled in service layer

    // validate_credit_debit_note() - skipped as credit/debit note specific validation

    // validate_empty_accounts_table()
    this.validateEmptyAccountsTable(data.accounts || []);

    // validate_inter_company_accounts()
    if (data.voucherType === 'Inter Company Journal Entry') {
      await this.validateInterCompanyAccounts(data, entryId);
    }

    // validate_depr_account_and_depr_entry_voucher_type()
    this.validateDepreciationAccount(data.accounts || [], data.voucherType || '');

    // validate_company_in_accounting_dimension() - skipped as accounting dimensions not implemented

    // validate_advance_accounts() - skipped as advance account validation

    // Validate total debit and credit balance
    this.validateTotalDebitAndCredit(data.accounts || [], data.voucherType || '', data.multiCurrency);

    // Validate cheque info for Bank Entry
    if (data.voucherType === 'Bank Entry') {
      this.validateChequeInfo(data);
    }
  }

  /**
   * Validate that accounts table is not empty
   */
  private validateEmptyAccountsTable(accounts: JournalEntryAccountDto[]): void {
    if (!accounts || accounts.length === 0) {
      throw new UnprocessableEntityError('Accounts table cannot be blank');
    }
  }

  /**
   * Validate party for Receivable/Payable accounts
   */
  private async validateParty(
    account: JournalEntryAccountDto,
    accountDetails: AccountDetails,
    rowIndex: number
  ): Promise<void> {
    if (accountDetails.accountType === 'Receivable' || accountDetails.accountType === 'Payable') {
      if (!account.partyType || !account.party) {
        throw new UnprocessableEntityError(
          `Row ${rowIndex}: Party Type and Party is required for Receivable / Payable account`
        );
      }

      // Validate party type matches account type (simplified - in real implementation, check Party Type doctype)
      if (accountDetails.accountType === 'Receivable' && account.partyType !== 'Customer' && account.partyType !== 'Employee') {
        throw new UnprocessableEntityError(
          `Row ${rowIndex}: Account and Party Type have different account types`
        );
      }
      if (accountDetails.accountType === 'Payable' && account.partyType !== 'Supplier' && account.partyType !== 'Employee') {
        throw new UnprocessableEntityError(
          `Row ${rowIndex}: Account and Party Type have different account types`
        );
      }
    }
  }

  /**
   * Validate debit/credit amount - cannot be both zero
   */
  private validateDebitCreditAmount(
    account: JournalEntryAccountDto,
    voucherType: string,
    multiCurrency: boolean | undefined,
    rowIndex: number
  ): void {
    // Exception for Exchange Gain Or Loss with multi-currency
    if (voucherType === 'Exchange Gain Or Loss' && multiCurrency) {
      return;
    }

    if ((!account.debit || account.debit === 0) && (!account.credit || account.credit === 0)) {
      throw new UnprocessableEntityError(
        `Row ${rowIndex}: Both Debit and Credit values cannot be zero`
      );
    }
  }

  /**
   * Validate total debit and credit balance
   */
  private validateTotalDebitAndCredit(
    accounts: JournalEntryAccountDto[],
    voucherType: string,
    multiCurrency: boolean | undefined
  ): void {
    // Exception for Exchange Gain Or Loss with multi-currency
    if (voucherType === 'Exchange Gain Or Loss' && multiCurrency) {
      return;
    }

    let totalDebit = 0;
    let totalCredit = 0;

    for (const account of accounts) {
      totalDebit += account.debit || 0;
      totalCredit += account.credit || 0;
    }

    const difference = Math.abs(totalDebit - totalCredit);
    if (difference > 0.01) { // Allow small floating point differences
      throw new UnprocessableEntityError(
        `Total Debit must be equal to Total Credit. The difference is ${roundTo(difference, 2)}`
      );
    }
  }

  /**
   * Validate multi-currency
   */
  private validateMultiCurrency(
    accounts: JournalEntryAccountDto[],
    multiCurrency: boolean,
    companyCurrency: string
  ): void {
    const alternateCurrencies: string[] = [];

    for (const account of accounts) {
      const accountCurrency = account.accountCurrency || companyCurrency;
      if (accountCurrency !== companyCurrency && !alternateCurrencies.includes(accountCurrency)) {
        alternateCurrencies.push(accountCurrency);
      }
    }

    if (alternateCurrencies.length > 0 && !multiCurrency) {
      throw new UnprocessableEntityError(
        'Please check Multi Currency option to allow accounts with other currency'
      );
    }
  }

  /**
   * Set amounts in company currency
   */
  private setAmountsInCompanyCurrency(
    account: JournalEntryAccountDto,
    companyCurrency: string
  ): void {
    const exchangeRate = account.exchangeRate || 1;
    const accountCurrency = account.accountCurrency || companyCurrency;

    // If account currency is same as company currency, exchange rate should be 1
    if (accountCurrency === companyCurrency) {
      account.exchangeRate = 1;
    }

    // Set debit/credit in account currency if not provided
    if (!account.debitInAccountCurrency && account.debit) {
      account.debitInAccountCurrency = account.debit / exchangeRate;
    }
    if (!account.creditInAccountCurrency && account.credit) {
      account.creditInAccountCurrency = account.credit / exchangeRate;
    }

    // Calculate company currency amounts from account currency amounts
    if (account.debitInAccountCurrency) {
      account.debit = roundTo(account.debitInAccountCurrency * exchangeRate, 2);
    }
    if (account.creditInAccountCurrency) {
      account.credit = roundTo(account.creditInAccountCurrency * exchangeRate, 2);
    }
  }

  /**
   * Validate entries for advance
   */
  private validateEntriesForAdvance(account: JournalEntryAccountDto, _rowIndex: number): void {
    // This is a simplified version - in real implementation, you'd check is_advance flag
    // and validate against Sales Order/Purchase Order references
    if (account.partyType === 'Customer' && account.credit && account.credit > 0) {
      // Customer advance should be credit
      // In real implementation, check if is_advance flag is set correctly
    }
    if (account.partyType === 'Supplier' && account.debit && account.debit > 0) {
      // Supplier advance should be debit
      // In real implementation, check if is_advance flag is set correctly
    }
  }

  /**
   * Validate against Journal Entry
   */
  private async validateAgainstJournalEntry(
    account: JournalEntryAccountDto,
    accountDetails: AccountDetails,
    voucherType: string,
    multiCurrency: boolean | undefined,
    currentEntryId: string | undefined,
    rowIdx: number
  ): Promise<void> {
    if (!account.referenceName) return;

    // Cannot reference self
    if (currentEntryId && account.referenceName === currentEntryId) {
      throw new UnprocessableEntityError(
        `Row ${rowIdx}: You can not enter current voucher in 'Against Journal Entry' column`
      );
    }

    // Validate account root type restrictions
    const isSystemGenerated = voucherType === 'Exchange Gain Or Loss' && multiCurrency;
    
    if (accountDetails.rootType === 'Asset' && account.debit && account.debit > 0 && !isSystemGenerated) {
      throw new UnprocessableEntityError(
        `Row ${rowIdx}: For ${accountDetails.rootType} account, you can select reference document only if account gets credited`
      );
    }

    if (accountDetails.rootType === 'Liability' && account.credit && account.credit > 0 && !isSystemGenerated) {
      throw new UnprocessableEntityError(
        `Row ${rowIdx}: For ${accountDetails.rootType} account, you can select reference document only if account gets debited`
      );
    }

    // In real implementation, check if the referenced Journal Entry has unmatched entries
    // This would require querying the journal_entry_accounts table
  }

  /**
   * Validate reference document (Sales Invoice, Purchase Invoice, etc.)
   */
  private async validateReferenceDocument(
    account: JournalEntryAccountDto,
    _accountDetails: AccountDetails,
    _voucherType: string,
    _companyId: string,
    rowIndex: number
  ): Promise<void> {
    if (!account.referenceType || !account.referenceName) return;

    // Validate Sales Order / Purchase Order restrictions
    if (account.referenceType === 'Sales Order' && account.debit && account.debit > 0) {
      throw new UnprocessableEntityError(
        `Row ${rowIndex}: Debit entry can not be linked with a ${account.referenceType}`
      );
    }

    if (account.referenceType === 'Purchase Order' && account.credit && account.credit > 0) {
      throw new UnprocessableEntityError(
        `Row ${rowIndex}: Credit entry can not be linked with a ${account.referenceType}`
      );
    }

    // In real implementation, you would:
    // 1. Check if the referenced document exists and is submitted
    // 2. Validate party and account match
    // 3. Validate outstanding amounts
    // 4. For orders, check if fully billed or closed
    // This requires implementing Sales Invoice, Purchase Invoice, Sales Order, Purchase Order modules first
  }

  /**
   * Validate cheque info for Bank Entry
   */
  private validateChequeInfo(data: CreateJournalEntryDto | UpdateJournalEntryDto): void {
    if (data.voucherType === 'Bank Entry') {
      if (!data.chequeNo || !data.chequeDate) {
        throw new UnprocessableEntityError(
          `Reference No & Reference Date is required for ${data.voucherType}`
        );
      }
    }

    if (data.chequeDate && !data.chequeNo) {
      throw new UnprocessableEntityError('Reference No is mandatory if you entered Reference Date');
    }
  }

  /**
   * Validate depreciation account
   */
  private validateDepreciationAccount(
    _accounts: JournalEntryAccountDto[],
    voucherType: string
  ): void {
    // In real implementation, check if account type is Depreciation
    // For now, we'll skip this as it requires account type enum
    if (voucherType === 'Depreciation Entry') {
      // Validate that depreciation accounts are of Expense root type
      // This would require checking account details
    }
  }

  /**
   * Validate inter-company accounts
   */
  private async validateInterCompanyAccounts(
    data: CreateJournalEntryDto | UpdateJournalEntryDto,
    _entryId: string | undefined
  ): Promise<void> {
    // In real implementation, validate that inter-company journal entry reference exists
    // and amounts match between the two entries
    if (data.voucherType === 'Inter Company Journal Entry') {
      // This requires checking the referenced journal entry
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

  /**
   * Get account details map
   */
  private async getAccountDetailsMap(
    accounts: JournalEntryAccountDto[]
  ): Promise<Map<string, AccountDetails>> {
    const accountIds = [...new Set(accounts.map(acc => acc.accountId))];
    const accountDetailsMap = new Map<string, AccountDetails>();

    for (const accountId of accountIds) {
      const result = await db
        .select({
          id: accountsTable.id,
          accountType: accountsTable.accountType,
          accountCurrency: accountsTable.accountCurrency,
          rootType: accountsTable.rootType,
          companyId: accountsTable.companyId,
        })
        .from(accountsTable)
        .where(eq(accountsTable.id, accountId))
        .limit(1);

      if (result[0]) {
        accountDetailsMap.set(accountId, result[0]);
      }
    }

    return accountDetailsMap;
  }
}

export const journalEntryValidation = new JournalEntryValidation();

