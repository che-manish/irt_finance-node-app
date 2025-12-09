/**
 * Bank Account Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

export class BankAccountBusinessLogic {
  /**
   * Replicate Frappe's set_default_account()
   * Sets default account for company
   */
  setDefaultAccount(
    companyId: string,
    accountId: string,
    existingDefaultAccounts: Array<{ companyId: string; accountId: string; isDefault: boolean }>
  ): Array<{ companyId: string; accountId: string; isDefault: boolean }> {
    // Unset existing default for company
    const updated = existingDefaultAccounts.map(acc => ({
      ...acc,
      isDefault: acc.companyId === companyId ? acc.accountId === accountId : acc.isDefault,
    }));

    return updated;
  }

  /**
   * Replicate Frappe's validate_account_type()
   * Validates account type matches bank account
   */
  validateAccountType(
    accountType: string
  ): boolean {
    return accountType === 'Bank' || accountType === 'Cash';
  }
}

export const bankAccountBusinessLogic = new BankAccountBusinessLogic();

