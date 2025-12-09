/**
 * Mode of Payment Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

export class ModeOfPaymentBusinessLogic {
  /**
   * Replicate Frappe's get_default_account()
   * Gets default account for mode of payment and company
   */
  getDefaultAccount(
    _modeOfPaymentId: string,
    companyId: string,
    accounts: Array<{ companyId: string; defaultAccountId: string }>
  ): string | null {
    const account = accounts.find(acc => acc.companyId === companyId);
    return account?.defaultAccountId || null;
  }
}

export const modeOfPaymentBusinessLogic = new ModeOfPaymentBusinessLogic();

