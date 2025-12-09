/**
 * Journal Entry Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 * These functions handle calculations, transformations, and data processing
 */

import { CreateJournalEntryDto, UpdateJournalEntryDto, JournalEntryAccountDto } from '../types/journalEntry.types';
import { roundTo } from '../../../../../shared/utils/helpers';
import { accounts } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

interface AccountDetails {
  accountCurrency: string | null;
  accountType: string | null;
}

export class JournalEntryBusinessLogic {
  /**
   * Replicate Frappe's set_amounts_in_company_currency()
   * Sets debit/credit in company currency based on account currency and exchange rate
   */
  setAmountsInCompanyCurrency(
    accounts: JournalEntryAccountDto[],
    _companyCurrency: string,
    voucherType?: string,
    multiCurrency?: boolean
  ): JournalEntryAccountDto[] {
    // Skip for Exchange Gain Or Loss with multi currency
    if (voucherType === 'Exchange Gain Or Loss' && multiCurrency) {
      return accounts;
    }

    return accounts.map(account => {
      const exchangeRate = account.exchangeRate || 1;

      // Set debit/credit in account currency if not provided
      if (!account.debitInAccountCurrency && account.debit) {
        account.debitInAccountCurrency = account.debit / exchangeRate;
      }
      if (!account.creditInAccountCurrency && account.credit) {
        account.creditInAccountCurrency = account.credit / exchangeRate;
      }

      // Calculate company currency amounts from account currency amounts
      if (account.debitInAccountCurrency !== undefined) {
        account.debit = roundTo(account.debitInAccountCurrency * exchangeRate, 2);
      }
      if (account.creditInAccountCurrency !== undefined) {
        account.credit = roundTo(account.creditInAccountCurrency * exchangeRate, 2);
      }

      return account;
    });
  }

  /**
   * Replicate Frappe's set_total_debit_credit()
   * Calculates total debit, total credit, and difference
   */
  setTotalDebitCredit(accounts: JournalEntryAccountDto[]): {
    totalDebit: number;
    totalCredit: number;
    difference: number;
  } {
    let totalDebit = 0;
    let totalCredit = 0;

    for (const account of accounts) {
      // Check if both debit and credit are set (not allowed)
      if (account.debit && account.credit && account.debit > 0 && account.credit > 0) {
        throw new Error('You cannot credit and debit same account at the same time');
      }

      totalDebit += account.debit || 0;
      totalCredit += account.credit || 0;
    }

    const difference = roundTo(totalDebit - totalCredit, 2);

    return {
      totalDebit: roundTo(totalDebit, 2),
      totalCredit: roundTo(totalCredit, 2),
      difference,
    };
  }

  /**
   * Replicate Frappe's set_against_account()
   * Sets the "against_account" field for each account entry
   */
  setAgainstAccount(
    accounts: JournalEntryAccountDto[],
    voucherType?: string
  ): JournalEntryAccountDto[] {
    // For Deferred Revenue/Expense, get against account from reference
    if (voucherType === 'Deferred Revenue' || voucherType === 'Deferred Expense') {
      // This would require fetching customer/supplier from reference document
      // For now, we'll use the standard logic
      return this.setStandardAgainstAccount(accounts);
    }

    return this.setStandardAgainstAccount(accounts);
  }

  /**
   * Standard logic for setting against account
   */
  private setStandardAgainstAccount(accounts: JournalEntryAccountDto[]): JournalEntryAccountDto[] {
    const accountsDebitedSet = new Set<string>();
    const accountsCreditedSet = new Set<string>();

    // First pass: collect all debited and credited accounts/parties
    for (const account of accounts) {
      if (account.debit && account.debit > 0) {
        accountsDebitedSet.add(account.party || account.accountId);
      }
      if (account.credit && account.credit > 0) {
        accountsCreditedSet.add(account.party || account.accountId);
      }
    }

    const accountsDebited = Array.from(accountsDebitedSet);
    const accountsCredited = Array.from(accountsCreditedSet);

    // Second pass: set against_account
    return accounts.map(account => {
      if (account.debit && account.debit > 0) {
        account.againstAccount = accountsCredited.join(', ');
      }
      if (account.credit && account.credit > 0) {
        account.againstAccount = accountsDebited.join(', ');
      }
      return account;
    });
  }

  /**
   * Replicate Frappe's create_remarks()
   * Creates remarks string from user remarks, cheque info, and references
   */
  createRemarks(
    data: CreateJournalEntryDto | UpdateJournalEntryDto,
    companyCurrency: string
  ): string {
    const remarks: string[] = [];

    // Add user remark
    if (data.userRemark) {
      remarks.push(`Note: ${data.userRemark}`);
    }

    // Add cheque info
    if (data.chequeNo) {
      if (data.chequeDate) {
        const chequeDate = new Date(data.chequeDate).toLocaleDateString();
        remarks.push(`Reference #${data.chequeNo} dated ${chequeDate}`);
      } else {
        throw new Error('Please enter Reference date');
      }
    }

    // Add reference remarks
    if (data.accounts) {
      for (const account of data.accounts) {
        if (account.referenceType === 'Sales Invoice' && account.credit) {
          remarks.push(
            `${this.formatMoney(account.credit, companyCurrency)} against Sales Invoice ${account.referenceName}`
          );
        }

        if (account.referenceType === 'Sales Order' && account.credit) {
          remarks.push(
            `${this.formatMoney(account.credit, companyCurrency)} against Sales Order ${account.referenceName}`
          );
        }

        if (account.referenceType === 'Purchase Invoice' && account.debit) {
          // Would need to fetch bill_no and bill_date from Purchase Invoice
          remarks.push(
            `${this.formatMoney(account.debit, companyCurrency)} against Purchase Invoice ${account.referenceName}`
          );
        }

        if (account.referenceType === 'Purchase Order' && account.debit) {
          remarks.push(
            `${this.formatMoney(account.debit, companyCurrency)} against Purchase Order ${account.referenceName}`
          );
        }
      }
    }

    return remarks.join('\n');
  }

  /**
   * Replicate Frappe's get_title()
   * Generates title from pay_to_recd_from or first account
   */
  getTitle(
    accounts: JournalEntryAccountDto[],
    payToRecdFrom?: string
  ): string {
    if (payToRecdFrom) {
      return payToRecdFrom;
    }

    if (accounts.length > 0) {
      return accounts[0].accountId;
    }

    return '';
  }

  /**
   * Replicate Frappe's set_print_format_fields()
   * Sets fields for print format (pay_to_recd_from, total_amount, etc.)
   */
  async setPrintFormatFields(
    accounts: JournalEntryAccountDto[]
  ): Promise<{
    payToRecdFrom?: string;
    totalAmount?: number;
    totalAmountCurrency?: string;
  }> {
    let bankAmount = 0;
    let partyAmount = 0;
    let currency: string | undefined;
    let bankAccountCurrency: string | undefined;
    let partyAccountCurrency: string | undefined;
    let payToRecdFrom: string | undefined;
    let partyType: string | undefined;

    for (const account of accounts) {
      // Check if account is party account (Customer/Supplier)
      if (account.partyType && ['Customer', 'Supplier'].includes(account.partyType) && account.party) {
        if (!partyType) {
          partyType = account.partyType;
        }
        if (!payToRecdFrom) {
          payToRecdFrom = account.party;
        }

        if (payToRecdFrom === account.party) {
          partyAmount += account.debitInAccountCurrency || account.creditInAccountCurrency || 0;
          partyAccountCurrency = account.accountCurrency;
        }
      }

      // Check if account is Bank/Cash account
      if (account.accountId) {
        const accountDetails = await this.getAccountDetails(account.accountId);
        if (accountDetails?.accountType === 'Bank' || accountDetails?.accountType === 'Cash') {
          bankAmount += account.debitInAccountCurrency || account.creditInAccountCurrency || 0;
          bankAccountCurrency = account.accountCurrency;
        }
      }
    }

    let totalAmount = 0;
    if (bankAmount) {
      totalAmount = bankAmount;
      currency = bankAccountCurrency;
    } else {
      totalAmount = partyAmount;
      currency = partyAccountCurrency;
    }

    return {
      payToRecdFrom,
      totalAmount: roundTo(totalAmount, 2),
      totalAmountCurrency: currency,
    };
  }

  /**
   * Replicate Frappe's set_exchange_rate()
   * Sets exchange rate for each account based on account currency
   */
  async setExchangeRate(
    accounts: JournalEntryAccountDto[],
    companyCurrency: string
  ): Promise<JournalEntryAccountDto[]> {
    return Promise.all(
      accounts.map(async account => {
        const accountCurrency = account.accountCurrency || companyCurrency;

        // If account currency is same as company currency, exchange rate is 1
        if (accountCurrency === companyCurrency) {
          account.exchangeRate = 1;
          return account;
        }

        // If exchange rate not set or is 1, fetch it
        if (!account.exchangeRate || account.exchangeRate === 1) {
          // For Sales Invoice/Purchase Invoice references, get rate from invoice
          if (
            account.referenceType &&
            ['Sales Invoice', 'Purchase Invoice'].includes(account.referenceType) &&
            account.referenceName
          ) {
            // Would need to fetch conversion_rate from invoice
            // For now, default to 1
            account.exchangeRate = 1;
          } else {
            // Get exchange rate from exchange rate table (would need to implement)
            // For now, default to 1
            account.exchangeRate = 1;
          }
        }

        if (!account.exchangeRate) {
          throw new Error(`Row: Exchange Rate is mandatory for account ${account.accountId}`);
        }

        return account;
      })
    );
  }

  /**
   * Helper: Get account details
   */
  private async getAccountDetails(accountId: string): Promise<AccountDetails | null> {
    const [account] = await db
      .select({
        accountCurrency: accounts.accountCurrency,
        accountType: accounts.accountType,
      })
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1);

    return account || null;
  }

  /**
   * Helper: Format money
   */
  private formatMoney(amount: number, currency: string): string {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export const journalEntryBusinessLogic = new JournalEntryBusinessLogic();

