import { CreateAssetDto, UpdateAssetDto } from '../types/asset.types';
import { UnprocessableEntityError, NotFoundError } from '../../../../../shared/utils/errors';
import { companies, costCenters, purchaseInvoices } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

interface CompanyDetails {
  id: string;
  defaultCurrency: string | null;
  depreciationCostCenter?: string | null;
}

interface CostCenterDetails {
  id: string;
  companyId: string;
  isGroup: boolean | null;
}

export class AssetValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateAsset(
    data: CreateAssetDto | UpdateAssetDto,
    _assetId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    await this.validateCategory(data);
    await this.validatePrecision(data);
    await this.validateLinkedPurchaseDocs(data);
    await this.setPurchaseDocRowItem(data);
    await this.validateAssetValues(data);
    await this.validateAssetAndReference(data);
    await this.validateItem(data);
    await this.validateCostCenter(data);
    await this.setMissingValues(data);
    await this.validateGrossAndPurchaseAmount(data);
    // validate_finance_books - skipped as finance_books table not implemented yet
  }

  /**
   * Replicate Frappe's validate_category()
   */
  private async validateCategory(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    if (!data.assetCategory || !data.calculateDepreciation) {
      return;
    }
    // In a real implementation, check if category is non-depreciable
    // For now, we'll skip as asset_category table not implemented
  }

  /**
   * Replicate Frappe's validate_precision()
   */
  private async validatePrecision(_data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    // Precision validation is handled by database schema and roundTo() helper
    // No additional validation needed here
  }

  /**
   * Replicate Frappe's validate_linked_purchase_docs()
   */
  private async validateLinkedPurchaseDocs(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    if (data.purchaseInvoice) {
      const [invoice] = await db
        .select()
        .from(purchaseInvoices)
        .where(eq(purchaseInvoices.id, data.purchaseInvoice))
        .limit(1);

      if (!invoice) {
        throw new NotFoundError(`Purchase Invoice ${data.purchaseInvoice} not found`);
      }

      if (invoice.status !== 'Submitted') {
        throw new UnprocessableEntityError(
          `Purchase Invoice ${data.purchaseInvoice} is still in Draft. Please submit it before saving the Asset.`
        );
      }

      if (invoice.companyId !== data.companyId) {
        throw new UnprocessableEntityError(
          `Company of asset and purchase invoice ${data.purchaseInvoice} doesn't match.`
        );
      }
    }

    // Similar validation for purchase_receipt when implemented
  }

  /**
   * Replicate Frappe's set_purchase_doc_row_item()
   */
  private async setPurchaseDocRowItem(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    if (data.isExistingAsset || data.isCompositeAsset) {
      return;
    }

    // Set purchase_amount = net_purchase_amount (handled in service layer)
    // Link purchase document item (handled in service layer)
  }

  /**
   * Replicate Frappe's validate_asset_values()
   */
  private async validateAssetValues(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    // Validate net purchase amount is mandatory (unless composite asset)
    if (!data.isCompositeAsset && data.netPurchaseAmount !== undefined && data.netPurchaseAmount === 0) {
      throw new UnprocessableEntityError('Net Purchase Amount is mandatory');
    }

    // Validate depreciation settings
    if (data.calculateDepreciation) {
      if (!data.depreciationMethod) {
        throw new UnprocessableEntityError('Enter depreciation details');
      }
      // isFullyDepreciated check would be done if field exists in schema
    }

    // Validate available for use date
    if (data.availableForUseDate && data.purchaseDate) {
      const purchaseDate = new Date(data.purchaseDate);
      const availableDate = new Date(data.availableForUseDate);
      if (availableDate < purchaseDate) {
        throw new UnprocessableEntityError('Available-for-use Date should be after purchase date');
      }
    }
  }

  /**
   * Replicate Frappe's validate_asset_and_reference()
   */
  private async validateAssetAndReference(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    if (data.purchaseInvoice) {
      const [invoice] = await db
        .select()
        .from(purchaseInvoices)
        .where(eq(purchaseInvoices.id, data.purchaseInvoice))
        .limit(1);

      if (invoice && invoice.companyId !== data.companyId) {
        throw new UnprocessableEntityError(
          `Company of asset and purchase document ${data.purchaseInvoice} doesn't match.`
        );
      }
    }

    if (data.isExistingAsset && data.purchaseInvoice) {
      throw new UnprocessableEntityError(
        `Purchase Invoice cannot be made against an existing asset`
      );
    }
  }

  /**
   * Replicate Frappe's validate_item()
   */
  private async validateItem(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    if (!data.itemCode) {
      return;
    }

    // In a real implementation, validate:
    // - Item exists
    // - Item is not disabled
    // - Item is_fixed_asset = true
    // - Item is_stock_item = false
    // For now, we'll just validate item code is not empty
    if (!data.itemCode.trim()) {
      throw new UnprocessableEntityError('Item Code is required');
    }
  }

  /**
   * Replicate Frappe's validate_cost_center()
   */
  private async validateCostCenter(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    if (data.costCenterId) {
      const costCenter = await this.getCostCenterDetails(data.costCenterId);
      if (!costCenter) {
        throw new NotFoundError(`Cost Center ${data.costCenterId} not found`);
      }

      if (costCenter.companyId !== data.companyId) {
        throw new UnprocessableEntityError(
          `Cost Center ${data.costCenterId} doesn't belong to Company ${data.companyId}`
        );
      }

      if (costCenter.isGroup) {
        throw new UnprocessableEntityError(
          `Cost Center ${data.costCenterId} is a group cost center and group cost centers cannot be used in transactions`
        );
      }
    } else {
      // If no cost center, check if company has depreciation_cost_center
      const company = await this.getCompanyDetails(data.companyId!);
      if (!company?.depreciationCostCenter) {
        throw new UnprocessableEntityError(
          `Please set a Cost Center for the Asset or set an Asset Depreciation Cost Center for the Company ${data.companyId}`
        );
      }
    }
  }

  /**
   * Replicate Frappe's set_missing_values()
   */
  private async setMissingValues(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    // Set asset_category from item if not provided (handled in service layer)
    // Set finance_books from item if not provided (handled in service layer)
    
    // Set asset_owner_company = company if asset_owner is Company
    if (data.assetOwner === 'Company' && !data.assetOwnerCompany && data.companyId) {
      data.assetOwnerCompany = data.companyId;
    }
  }

  /**
   * Replicate Frappe's validate_gross_and_purchase_amount()
   */
  private async validateGrossAndPurchaseAmount(data: CreateAssetDto | UpdateAssetDto): Promise<void> {
    if (data.isExistingAsset) {
      return;
    }

    // In Frappe, net_purchase_amount should equal purchase_amount for single asset
    // This is handled in the service layer where purchase_amount = net_purchase_amount
  }

  /**
   * Get company details
   */
  private async getCompanyDetails(companyId: string): Promise<CompanyDetails | null> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (!company) {
      return null;
    }

    return {
      id: company.id,
      defaultCurrency: company.defaultCurrency,
      // depreciationCostCenter would come from company settings if implemented
    };
  }

  /**
   * Get cost center details
   */
  private async getCostCenterDetails(costCenterId: string): Promise<CostCenterDetails | null> {
    const [costCenter] = await db
      .select()
      .from(costCenters)
      .where(eq(costCenters.id, costCenterId))
      .limit(1);

    if (!costCenter) {
      return null;
    }

    return {
      id: costCenter.id,
      companyId: costCenter.companyId,
      isGroup: costCenter.isGroup,
    };
  }
}

export const assetValidation = new AssetValidation();
