import {
  CreatePurchaseTaxesAndChargesTemplateDto,
  UpdatePurchaseTaxesAndChargesTemplateDto,
  CreatePurchaseTaxesAndChargesDto,
} from '../types/purchaseTaxesAndChargesTemplate.types';
import { UnprocessableEntityError } from '../../../../../shared/utils/errors';
import { purchaseTaxesAndChargesTemplateRepository } from '../repositories/purchaseTaxesAndChargesTemplate.repository';
import { accounts, companies, costCenters, taxCategories } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

interface AccountDetails {
  id: string;
  companyId: string;
  isGroup: boolean;
  isActive: boolean;
}

interface CompanyDetails {
  id: string;
}

interface CostCenterDetails {
  id: string;
  companyId: string;
  isActive: boolean;
}

interface TaxCategoryDetails {
  id: string;
  isActive: boolean;
}

export class PurchaseTaxesAndChargesTemplateValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate_taxes_and_charges_template() function order
   * Note: Frappe uses the same validation function for both Sales and Purchase templates
   */
  async validatePurchaseTaxesAndChargesTemplate(
    data: CreatePurchaseTaxesAndChargesTemplateDto | UpdatePurchaseTaxesAndChargesTemplateDto,
    templateId?: string
  ): Promise<void> {
    // Replicate Frappe's validate_taxes_and_charges_template() order
    if (data.isDefault !== undefined) {
      await this.validateDisabled(data.isDefault, undefined);
    }

    if (data.taxCategoryId) {
      await this.validateForTaxCategory(data.companyId || '', data.taxCategoryId, templateId);
    }

    if (data.taxes) {
      for (let idx = 0; idx < data.taxes.length; idx++) {
        const tax = data.taxes[idx];
        const rowIndex = idx + 1;
        this.validateTaxesAndCharges(tax, rowIndex, data.taxes);
        await this.validateAccountHead(rowIndex, tax.accountHeadId, data.companyId || '');
        if (tax.costCenterId) {
          await this.validateCostCenter(tax, data.companyId || '');
        }
        this.validateInclusiveTax(tax, rowIndex, data.taxes);
      }
    }
  }

  /**
   * Replicate Frappe's validate_disabled()
   */
  private async validateDisabled(isDefault: boolean, isActive?: boolean): Promise<void> {
    if (isDefault && isActive === false) {
      throw new UnprocessableEntityError('Disabled template must not be default template');
    }
  }

  /**
   * Replicate Frappe's validate_for_tax_category()
   */
  private async validateForTaxCategory(companyId: string, taxCategoryId: string, excludeId?: string): Promise<void> {
    const existing = await purchaseTaxesAndChargesTemplateRepository.findTemplateByTaxCategory(
      companyId,
      taxCategoryId,
      excludeId
    );

    if (existing && existing.id !== excludeId) {
      throw new UnprocessableEntityError(
        `A template with tax category already exists. Only one template is allowed with each tax category`
      );
    }
  }

  /**
   * Replicate Frappe's validate_taxes_and_charges()
   */
  private validateTaxesAndCharges(tax: CreatePurchaseTaxesAndChargesDto, rowIndex: number, _allTaxes: CreatePurchaseTaxesAndChargesDto[]): void {
    const chargeTypesThatCanHaveRowId = ['On Previous Row Amount', 'On Previous Row Total'];
    const chargeTypesThatCannotHaveRowId = ['Actual', 'On Net Total', 'On Item Quantity'];

    if (chargeTypesThatCannotHaveRowId.includes(tax.chargeType) && tax.rowId) {
      throw new UnprocessableEntityError(
        `Row ${rowIndex}: Can refer row only if the charge type is 'On Previous Row Amount' or 'On Previous Row Total'`
      );
    }

    if (chargeTypesThatCanHaveRowId.includes(tax.chargeType)) {
      if (rowIndex === 1) {
        throw new UnprocessableEntityError(
          `Row ${rowIndex}: Cannot select charge type as 'On Previous Row Amount' or 'On Previous Row Total' for first row`
        );
      }

      if (!tax.rowId) {
        throw new UnprocessableEntityError(`Row ${rowIndex}: Please specify a valid Row ID`);
      }

      const rowIdNum = parseInt(tax.rowId, 10);
      if (isNaN(rowIdNum) || rowIdNum >= rowIndex) {
        throw new UnprocessableEntityError(
          `Row ${rowIndex}: Cannot refer row number greater than or equal to current row number for this Charge type`
        );
      }
    }
  }

  /**
   * Replicate Frappe's validate_account_head()
   */
  private async validateAccountHead(idx: number, accountHeadId: string, companyId: string): Promise<void> {
    const account = await this.validateAccount(accountHeadId);

    if (account.companyId !== companyId) {
      throw new UnprocessableEntityError(
        `Row ${idx}: The Account ${accountHeadId} does not belong to the company ${companyId}`
      );
    }

    if (account.isGroup) {
      throw new UnprocessableEntityError(
        `Row ${idx}: You selected the account group ${accountHeadId} as Account. Please select a single account.`
      );
    }
  }

  /**
   * Replicate Frappe's validate_cost_center()
   */
  private async validateCostCenter(tax: CreatePurchaseTaxesAndChargesDto, companyId: string): Promise<void> {
    if (!tax.costCenterId) {
      return;
    }

    const costCenter = await this.validateCostCenterExists(tax.costCenterId);

    if (costCenter.companyId !== companyId) {
      throw new UnprocessableEntityError(
        `Cost Center ${tax.costCenterId} does not belong to Company ${companyId}`
      );
    }
  }

  /**
   * Replicate Frappe's validate_inclusive_tax()
   */
  private validateInclusiveTax(tax: CreatePurchaseTaxesAndChargesDto, rowIndex: number, allTaxes: CreatePurchaseTaxesAndChargesDto[]): void {
    if (!tax.includedInPrintRate) {
      return;
    }

    if (tax.chargeType === 'Actual') {
      throw new UnprocessableEntityError(
        `Row ${rowIndex}: Charge of type 'Actual' cannot be included in Item Rate or Paid Amount`
      );
    }

    if (tax.chargeType === 'On Previous Row Amount' && tax.rowId) {
      const rowIdNum = parseInt(tax.rowId, 10);
      if (!isNaN(rowIdNum) && rowIdNum > 0 && rowIdNum <= allTaxes.length) {
        const referredTax = allTaxes[rowIdNum - 1];
        if (!referredTax.includedInPrintRate) {
          throw new UnprocessableEntityError(
            `Row ${rowIndex}: To include tax in row ${rowIndex} in Item rate, taxes in row ${tax.rowId} must also be included`
          );
        }
      }
    }

    if (tax.chargeType === 'On Previous Row Total' && tax.rowId) {
      const rowIdNum = parseInt(tax.rowId, 10);
      if (!isNaN(rowIdNum) && rowIdNum > 0 && rowIdNum <= allTaxes.length) {
        // All rows before the referred tax should be inclusive
        for (let i = 0; i < rowIdNum - 1; i++) {
          if (!allTaxes[i].includedInPrintRate) {
            throw new UnprocessableEntityError(
              `Row ${rowIndex}: To include tax in row ${rowIndex} in Item rate, taxes in rows 1 - ${rowIdNum} must also be included`
            );
          }
        }
      }
    }
  }

  /**
   * Validate account exists and is active
   */
  async validateAccount(accountId: string): Promise<AccountDetails> {
    const [account] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1);

    if (!account) {
      throw new UnprocessableEntityError(`Account ${accountId} not found`);
    }

    if (!account.isActive) {
      throw new UnprocessableEntityError(`Account ${accountId} is inactive`);
    }

    return {
      id: account.id,
      companyId: account.companyId,
      isGroup: account.isGroup,
      isActive: account.isActive,
    };
  }

  /**
   * Validate company exists
   */
  async validateCompany(companyId: string): Promise<CompanyDetails> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (!company) {
      throw new UnprocessableEntityError(`Company ${companyId} not found`);
    }

    return {
      id: company.id,
    };
  }

  /**
   * Validate cost center exists and is active
   */
  async validateCostCenterExists(costCenterId: string): Promise<CostCenterDetails> {
    const [costCenter] = await db
      .select()
      .from(costCenters)
      .where(eq(costCenters.id, costCenterId))
      .limit(1);

    if (!costCenter) {
      throw new UnprocessableEntityError(`Cost Center ${costCenterId} not found`);
    }

    if (!costCenter.isActive) {
      throw new UnprocessableEntityError(`Cost Center ${costCenterId} is inactive`);
    }

    return {
      id: costCenter.id,
      companyId: costCenter.companyId,
      isActive: costCenter.isActive,
    };
  }

  /**
   * Validate tax category exists and is active
   */
  async validateTaxCategory(taxCategoryId: string): Promise<TaxCategoryDetails> {
    const [taxCategory] = await db
      .select()
      .from(taxCategories)
      .where(eq(taxCategories.id, taxCategoryId))
      .limit(1);

    if (!taxCategory) {
      throw new UnprocessableEntityError(`Tax Category ${taxCategoryId} not found`);
    }

    if (!taxCategory.isActive) {
      throw new UnprocessableEntityError(`Tax Category ${taxCategoryId} is inactive`);
    }

    return {
      id: taxCategory.id,
      isActive: taxCategory.isActive,
    };
  }
}

export const purchaseTaxesAndChargesTemplateValidation = new PurchaseTaxesAndChargesTemplateValidation();

