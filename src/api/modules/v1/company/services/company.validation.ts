import { CreateCompanyDto, UpdateCompanyDto } from '../types/company.types';
import { UnprocessableEntityError, ConflictError, NotFoundError } from '../../../../../shared/utils/errors';
import { companyRepository } from '../repositories/company.repository';

export class CompanyValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateCompany(
    data: CreateCompanyDto | UpdateCompanyDto,
    companyId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    await this.validateAbbr(data, companyId);
    // validate_default_accounts() - skipped as default accounts not in schema yet
    await this.validateCurrency(data);
    // validate_advance_account_currency() - skipped as advance accounts not in schema yet
    // validate_coa_input() - skipped as chart of accounts import not implemented
    // validate_perpetual_inventory() - skipped as inventory settings not in schema yet
    // validate_provisional_account_for_non_stock_items() - skipped
    // check_country_change() - handled in service layer
    // check_parent_changed() - handled in service layer
    // set_chart_of_accounts() - skipped as chart of accounts not implemented
    await this.validateParentCompany(data, companyId);
    // set_reporting_currency() - skipped as reporting currency not in schema yet
    // validate_inventory_account_settings() - skipped
    // cant_change_valuation_method() - skipped as valuation method not in schema yet
  }

  /**
   * Replicate Frappe's validate_abbr()
   */
  private async validateAbbr(
    data: CreateCompanyDto | UpdateCompanyDto,
    companyId?: string
  ): Promise<void> {
    if (!data.abbr) {
      // Generate abbreviation from name if not provided
      if (data.name) {
        (data as any).abbr = this.generateAbbr(data.name);
      }
      return;
    }

    // Validate abbreviation format (usually uppercase, 3-10 chars)
    if (data.abbr.length < 1 || data.abbr.length > 10) {
      throw new UnprocessableEntityError('Company abbreviation must be between 1 and 10 characters');
    }

    // Check if abbreviation already exists
    const exists = await companyRepository.abbrExists(data.abbr, companyId);
    if (exists) {
      throw new ConflictError(`Company abbreviation ${data.abbr} already exists`);
    }
  }

  /**
   * Generate abbreviation from company name
   */
  private generateAbbr(name: string): string {
    // Simple abbreviation: take first 3 uppercase letters
    const words = name.split(' ').filter(w => w.length > 0);
    if (words.length === 1) {
      return words[0].substring(0, 3).toUpperCase();
    }
    // Take first letter of each word
    return words.map(w => w[0]).join('').substring(0, 3).toUpperCase();
  }

  /**
   * Replicate Frappe's validate_currency()
   */
  private async validateCurrency(data: CreateCompanyDto | UpdateCompanyDto): Promise<void> {
    // Set default currency if not provided
    if (!data.defaultCurrency) {
      (data as any).defaultCurrency = 'USD';
    }

    // In a real implementation, validate currency code exists
    // For now, just ensure it's a valid format (3 uppercase letters)
    if (data.defaultCurrency && !/^[A-Z]{3}$/.test(data.defaultCurrency)) {
      throw new UnprocessableEntityError('Default currency must be a valid 3-letter currency code (e.g., USD, EUR)');
    }
  }

  /**
   * Replicate Frappe's validate_parent_company()
   */
  private async validateParentCompany(
    data: CreateCompanyDto | UpdateCompanyDto,
    companyId?: string
  ): Promise<void> {
    if (!data.parentCompany) {
      return;
    }

    // Cannot be own parent
    if (companyId && data.parentCompany === companyId) {
      throw new UnprocessableEntityError('Company cannot be its own parent');
    }

    // Validate parent company exists
    const parent = await companyRepository.findById(data.parentCompany);
    if (!parent) {
      throw new NotFoundError(`Parent company ${data.parentCompany} not found`);
    }

    // Parent must be a group company
    if (!parent.isGroup) {
      throw new UnprocessableEntityError('Parent company must be a group company');
    }
  }
}

export const companyValidation = new CompanyValidation();

