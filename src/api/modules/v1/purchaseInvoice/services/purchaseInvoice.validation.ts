import { CreatePurchaseInvoiceDto, UpdatePurchaseInvoiceDto, CreatePurchaseInvoiceItemDto } from '../types/purchaseInvoice.types';
import { UnprocessableEntityError, NotFoundError } from '../../../../../shared/utils/errors';
import { accounts as accountsTable, companies } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

interface AccountDetails {
  id: string;
  accountType: string | null;
  accountCurrency: string | null;
  rootType: string | null;
  companyId: string;
  disabled: boolean | null;
  isActive: boolean | null;
}

interface CompanyDetails {
  id: string;
  defaultCurrency: string | null;
}

export class PurchaseInvoiceValidation {
  /**
   * Main validation method - validates all business rules
   */
  async validatePurchaseInvoice(
    data: CreatePurchaseInvoiceDto | UpdatePurchaseInvoiceDto,
    _invoiceId?: string
  ): Promise<void> {
    // Validate items table is not empty
    this.validateEmptyItemsTable(data.items || []);

    // Get company details
    const company = await this.getCompanyDetails(data.companyId!);
    const companyCurrency = company.defaultCurrency || 'USD';

    // Validate supplier
    if (!data.supplier) {
      throw new UnprocessableEntityError('Supplier is required');
    }

    // Validate items
    for (let idx = 0; idx < (data.items || []).length; idx++) {
      const item = data.items![idx];
      
      // Validate item code
      if (!item.itemCode) {
        throw new UnprocessableEntityError(`Row ${idx + 1}: Item Code is required`);
      }

      // Validate quantity
      if (!item.qty || item.qty <= 0) {
        throw new UnprocessableEntityError(`Row ${idx + 1}: Quantity must be greater than zero`);
      }

      // Validate rate
      if (!item.rate || item.rate < 0) {
        throw new UnprocessableEntityError(`Row ${idx + 1}: Rate must be greater than or equal to zero`);
      }

      // Calculate item amounts for validation
      const amount = item.qty * item.rate;
      // Validate discount doesn't exceed amount
      if (item.discountAmount && item.discountAmount > amount) {
        throw new UnprocessableEntityError(`Row ${idx + 1}: Discount amount cannot exceed item amount`);
      }
      if (item.discountPercentage && item.discountPercentage > 100) {
        throw new UnprocessableEntityError(`Row ${idx + 1}: Discount percentage cannot exceed 100%`);
      }

      // Validate expense account if provided
      if (item.expenseAccount) {
        const accountDetails = await this.getAccountDetails(item.expenseAccount);
        if (!accountDetails) {
          throw new NotFoundError(`Row ${idx + 1}: Expense Account ${item.expenseAccount} not found`);
        }
        if (!accountDetails.isActive) {
          throw new UnprocessableEntityError(`Row ${idx + 1}: Expense Account ${item.expenseAccount} is disabled`);
        }
        this.validateAccountCompany(accountDetails, data.companyId!);
      }
    }

    // Validate credit to account (payable account)
    if (data.creditTo) {
      const creditToDetails = await this.getAccountDetails(data.creditTo);
      if (!creditToDetails) {
        throw new NotFoundError(`Credit To account ${data.creditTo} not found`);
      }
      if (!creditToDetails.isActive) {
        throw new UnprocessableEntityError(`Credit To account ${data.creditTo} is disabled`);
      }
      this.validateAccountCompany(creditToDetails, data.companyId!);
      
      // Should be a Payable account
      if (creditToDetails.accountType !== 'Payable' && creditToDetails.rootType !== 'Liability') {
        // Allow but warn - not strict in Frappe
      }
    }

    // Validate return against
    if (data.isReturn && data.returnAgainst) {
      // In a real implementation, validate that returnAgainst exists and is submitted
    }

    // Set exchange rate if not provided
    if (!data.conversionRate) {
      data.conversionRate = 1;
    }

    // Set currency if not provided
    if (!data.currency) {
      data.currency = companyCurrency;
    }
  }

  /**
   * Validate that items table is not empty
   */
  private validateEmptyItemsTable(items: CreatePurchaseInvoiceItemDto[]): void {
    if (!items || items.length === 0) {
      throw new UnprocessableEntityError('Items table cannot be blank');
    }
  }

  /**
   * Validate account belongs to company
   */
  private validateAccountCompany(accountDetails: AccountDetails, companyId: string): void {
    if (accountDetails.companyId !== companyId) {
      throw new UnprocessableEntityError(
        `Account ${accountDetails.id} does not belong to company ${companyId}`
      );
    }
  }

  /**
   * Get company details
   */
  private async getCompanyDetails(companyId: string): Promise<CompanyDetails> {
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
   * Get account details
   */
  private async getAccountDetails(accountId: string): Promise<AccountDetails | null> {
    const [account] = await db
      .select()
      .from(accountsTable)
      .where(eq(accountsTable.id, accountId))
      .limit(1);

    if (!account) {
      return null;
    }

    return {
      id: account.id,
      accountType: account.accountType,
      accountCurrency: account.accountCurrency,
      rootType: account.rootType,
      companyId: account.companyId,
      disabled: account.isActive === false,
      isActive: account.isActive,
    };
  }
}

export const purchaseInvoiceValidation = new PurchaseInvoiceValidation();

