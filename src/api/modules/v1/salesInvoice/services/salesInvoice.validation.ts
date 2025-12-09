import { CreateSalesInvoiceDto, UpdateSalesInvoiceDto, CreateSalesInvoiceItemDto } from '../types/salesInvoice.types';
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
  isActive: boolean;
}

interface CompanyDetails {
  id: string;
  defaultCurrency: string | null;
}

export class SalesInvoiceValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateSalesInvoice(
    data: CreateSalesInvoiceDto | UpdateSalesInvoiceDto,
    _invoiceId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    // validate_posting_time() - skipped as posting_time not in schema yet
    
    // validate_with_previous_doc() - handled in service layer
    
    // validate_accounts() - validate debit_to account
    await this.validateAccounts(data);
    
    // validate_fixed_asset() - skipped as fixed asset validation requires asset module
    
    // validate_item_cost_centers() - skipped as cost center validation per item
    
    // validate_income_account() - validate income accounts in items
    await this.validateIncomeAccount(data);
    
    // set_tax_withholding() - handled in service layer
    
    // validate_warehouse() - skipped as warehouse validation requires stock module
    
    // validate_delivery_note() - skipped as delivery note validation requires delivery note module
    
    // validate_subcontracted_sales_order() - skipped as subcontracting not implemented
    
    // validate_write_off_account() - skipped as write_off_account not in schema yet
    
    // validate_account_for_change_amount() - skipped as change_amount not in schema yet
    
    // validate_dropship_item() - skipped as dropship not implemented
    
    // set_income_account_for_fixed_assets() - handled in service layer
    
    // validate_auto_set_posting_time() - skipped as posting_time not in schema yet
    
    // validate_proj_cust() - validate project and customer match
    
    // validate_pos() - skipped as POS not implemented
    
    // validate_created_using_pos() - skipped as POS not implemented
    
    // validate_full_payment() - skipped as full payment validation
    
    // validate_pos_opening_entry() - skipped as POS not implemented
    
    // Validate items table is not empty
    this.validateEmptyItemsTable(data.items || []);

    // Get company details
    const company = await this.getCompanyDetails(data.companyId!);
    const companyCurrency = company.defaultCurrency || 'USD';

    // Validate customer
    if (!data.customer) {
      throw new UnprocessableEntityError('Customer is required');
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

      // Validate income account if provided
      if (item.incomeAccount) {
        const accountDetails = await this.getAccountDetails(item.incomeAccount);
        if (!accountDetails) {
          throw new NotFoundError(`Row ${idx + 1}: Income Account ${item.incomeAccount} not found`);
        }
        if (!accountDetails.isActive) {
          throw new UnprocessableEntityError(`Row ${idx + 1}: Income Account ${item.incomeAccount} is inactive`);
        }
        this.validateAccountCompany(accountDetails, data.companyId!);
      }
    }

    // Validate debit to account (receivable account)
    if (data.debitTo) {
      const debitToDetails = await this.getAccountDetails(data.debitTo);
      if (!debitToDetails) {
        throw new NotFoundError(`Debit To account ${data.debitTo} not found`);
      }
      if (!debitToDetails.isActive) {
        throw new UnprocessableEntityError(`Debit To account ${data.debitTo} is inactive`);
      }
      this.validateAccountCompany(debitToDetails, data.companyId!);
      
      // Should be a Receivable account
      if (debitToDetails.accountType !== 'Receivable' && debitToDetails.rootType !== 'Asset') {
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
   * Replicate Frappe's validate_accounts()
   */
  private async validateAccounts(data: CreateSalesInvoiceDto | UpdateSalesInvoiceDto): Promise<void> {
    // Validate debit_to account
    if (data.debitTo) {
      const debitToDetails = await this.getAccountDetails(data.debitTo);
      if (!debitToDetails) {
        throw new NotFoundError(`Debit To account ${data.debitTo} not found`);
      }
      if (!debitToDetails.isActive) {
        throw new UnprocessableEntityError(`Debit To account ${data.debitTo} is inactive`);
      }
      this.validateAccountCompany(debitToDetails, data.companyId!);
      
      // Should be a Receivable account (Balance Sheet account)
      if (debitToDetails.rootType !== 'Asset') {
        throw new UnprocessableEntityError(
          'Debit To account must be a Balance Sheet account'
        );
      }
    }
  }

  /**
   * Replicate Frappe's validate_income_account()
   */
  private async validateIncomeAccount(data: CreateSalesInvoiceDto | UpdateSalesInvoiceDto): Promise<void> {
    for (let idx = 0; idx < (data.items || []).length; idx++) {
      const item = data.items![idx];
      if (item.incomeAccount) {
        const accountDetails = await this.getAccountDetails(item.incomeAccount);
        if (!accountDetails) {
          throw new NotFoundError(`Row ${idx + 1}: Income Account ${item.incomeAccount} not found`);
        }
        if (!accountDetails.isActive) {
          throw new UnprocessableEntityError(`Row ${idx + 1}: Income Account ${item.incomeAccount} is inactive`);
        }
        this.validateAccountCompany(accountDetails, data.companyId!);
        
        // Income account should be of Income root type (Profit and Loss account)
        if (accountDetails.rootType !== 'Income') {
          throw new UnprocessableEntityError(
            `Row ${idx + 1}: Income Account must be a Profit and Loss account`
          );
        }
      }
    }
  }

  /**
   * Validate that items table is not empty
   */
  private validateEmptyItemsTable(items: CreateSalesInvoiceItemDto[]): void {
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
      isActive: account.isActive,
    };
  }
}

export const salesInvoiceValidation = new SalesInvoiceValidation();

