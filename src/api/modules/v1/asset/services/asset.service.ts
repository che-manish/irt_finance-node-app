import { assetRepository } from '../repositories/asset.repository';
import { CreateAssetDto, UpdateAssetDto, AssetResponse } from '../types/asset.types';
import { NotFoundError, ConflictError } from '../../../../../shared/utils/errors';
import { roundTo } from '../../../../../shared/utils/helpers';
import { glEntryService } from '../../../../../core/services/gl-entry.service';
import { assetValidation } from './asset.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { assetBusinessLogic } from './asset.businessLogic';
// import { NewGLEntry } from '../../../../../db/schema'; // Unused for now

export class AssetService {
  async getAllAssets(filters?: {
    companyId?: string;
    status?: string;
    assetCategory?: string;
    location?: string;
    search?: string;
  }): Promise<AssetResponse[]> {
    const assets = await assetRepository.findAll(filters);
    return assets.map(asset => ({
      ...asset,
      isActive: asset.isActive ?? true,
    }));
  }

  async getAssetById(id: string): Promise<AssetResponse> {
    const asset = await assetRepository.findById(id, false);
    
    if (!asset) {
      throw new NotFoundError('Asset not found');
    }

    return {
      ...asset,
      isActive: asset.isActive ?? true,
    };
  }

  async createAsset(
    data: CreateAssetDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AssetResponse> {
    // Run all Frappe business logic validations
    await assetValidation.validateAsset(data);

    // Calculate total asset cost
    const netPurchaseAmount = data.netPurchaseAmount || 0;
    const additionalAssetCost = data.additionalAssetCost || 0;
    const totalAssetCost = netPurchaseAmount + additionalAssetCost;

    // Prepare asset data
    const purchaseDate = new Date(data.purchaseDate);
    const availableForUseDate = data.availableForUseDate ? new Date(data.availableForUseDate) : undefined;
    const insuranceStartDate = data.insuranceStartDate ? new Date(data.insuranceStartDate) : undefined;
    const insuranceEndDate = data.insuranceEndDate ? new Date(data.insuranceEndDate) : undefined;

    const assetData = {
      namingSeries: data.namingSeries,
      itemCode: data.itemCode,
      itemName: data.itemName,
      assetName: data.assetName,
      assetCategory: data.assetCategory,
      companyId: data.companyId,
      location: data.location,
      status: 'Draft',
      assetOwner: data.assetOwner || 'Company',
      assetOwnerCompany: data.assetOwnerCompany,
      supplier: data.supplier,
      customer: data.customer,
      custodian: data.custodian,
      costCenterId: data.costCenterId,
      department: data.department,
      purchaseDate: purchaseDate.toISOString().split('T')[0],
      availableForUseDate: availableForUseDate ? availableForUseDate.toISOString().split('T')[0] : undefined,
      purchaseInvoice: data.purchaseInvoice,
      purchaseInvoiceItem: data.purchaseInvoiceItem,
      purchaseReceipt: data.purchaseReceipt,
      purchaseReceiptItem: data.purchaseReceiptItem,
      netPurchaseAmount: roundTo(netPurchaseAmount, 2).toString(),
      purchaseAmount: roundTo(netPurchaseAmount, 2).toString(),
      additionalAssetCost: roundTo(additionalAssetCost, 2).toString(),
      totalAssetCost: roundTo(totalAssetCost, 2).toString(),
      assetQuantity: data.assetQuantity || 1,
      calculateDepreciation: data.calculateDepreciation || false,
      depreciationMethod: data.depreciationMethod,
      frequencyOfDepreciation: data.frequencyOfDepreciation,
      totalNumberOfDepreciations: data.totalNumberOfDepreciations,
      openingAccumulatedDepreciation: data.openingAccumulatedDepreciation 
        ? roundTo(data.openingAccumulatedDepreciation, 2).toString() 
        : '0',
      openingNumberOfBookedDepreciations: data.openingNumberOfBookedDepreciations || 0,
      isExistingAsset: data.isExistingAsset || false,
      isCompositeAsset: data.isCompositeAsset || false,
      isCompositeComponent: data.isCompositeComponent || false,
      policyNumber: data.policyNumber,
      insurer: data.insurer,
      insuredValue: data.insuredValue ? roundTo(data.insuredValue, 2).toString() : undefined,
      insuranceStartDate: insuranceStartDate ? insuranceStartDate.toISOString().split('T')[0] : undefined,
      insuranceEndDate: insuranceEndDate ? insuranceEndDate.toISOString().split('T')[0] : undefined,
      maintenanceRequired: data.maintenanceRequired || false,
      remarks: data.remarks,
      isActive: true,
    };

    // Create asset
    const asset = await assetRepository.create(assetData);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CREATE',
        entityType: 'Asset',
        entityId: asset.id,
        description: `Created asset: ${asset.assetName}`,
        currentData: {
          assetName: asset.assetName,
          itemCode: asset.itemCode,
          companyId: asset.companyId,
          totalAssetCost: asset.totalAssetCost,
          status: asset.status,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...asset,
      isActive: asset.isActive ?? true,
    };
  }

  async updateAsset(
    id: string,
    data: UpdateAssetDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AssetResponse> {
    const existingAsset = await assetRepository.findById(id, false);
    
    if (!existingAsset) {
      throw new NotFoundError('Asset not found');
    }

    if (!existingAsset.isActive) {
      throw new ConflictError('Cannot update deleted asset');
    }

    if (existingAsset.status === 'Submitted') {
      throw new ConflictError('Cannot update submitted asset');
    }

    // Run validations
    const updateData = { ...existingAsset, ...data };
    await assetValidation.validateAsset(updateData as CreateAssetDto, id);

    // Recalculate total asset cost if amounts are updated
    let updatePayload: any = {};
    if (data.netPurchaseAmount !== undefined || data.additionalAssetCost !== undefined) {
      const netPurchaseAmount = data.netPurchaseAmount ?? parseFloat(existingAsset.netPurchaseAmount || '0');
      const additionalAssetCost = data.additionalAssetCost ?? parseFloat(existingAsset.additionalAssetCost || '0');
      const totalAssetCost = netPurchaseAmount + additionalAssetCost;
      
      updatePayload.netPurchaseAmount = roundTo(netPurchaseAmount, 2).toString();
      updatePayload.additionalAssetCost = roundTo(additionalAssetCost, 2).toString();
      updatePayload.totalAssetCost = roundTo(totalAssetCost, 2).toString();
    }

    if (data.purchaseDate) {
      updatePayload.purchaseDate = new Date(data.purchaseDate).toISOString().split('T')[0];
    }
    if (data.availableForUseDate) {
      updatePayload.availableForUseDate = new Date(data.availableForUseDate).toISOString().split('T')[0];
    }

    // Update asset
    const updated = await assetRepository.update(id, {
      ...data,
      ...updatePayload,
    });

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Asset',
        id,
        {
          assetName: existingAsset.assetName,
          totalAssetCost: existingAsset.totalAssetCost,
          status: existingAsset.status,
        },
        {
          assetName: updated.assetName,
          totalAssetCost: updated.totalAssetCost,
          status: updated.status,
        },
        `Updated asset: ${updated.assetName}`,
        undefined,
        ipAddress,
        userAgent
      );
    }

    return {
      ...updated,
      isActive: updated.isActive ?? true,
    };
  }

  async deleteAsset(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AssetResponse> {
    const asset = await assetRepository.findById(id, false);
    
    if (!asset) {
      throw new NotFoundError('Asset not found');
    }

    if (!asset.isActive) {
      throw new ConflictError('Asset is already deleted');
    }

    if (asset.status === 'Submitted') {
      throw new ConflictError('Cannot delete submitted asset. Cancel it first.');
    }

    // Soft delete
    const deleted = await assetRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'DELETE',
        entityType: 'Asset',
        entityId: id,
        description: `Deleted asset: ${asset.assetName}`,
        currentData: {
          assetName: asset.assetName,
          totalAssetCost: asset.totalAssetCost,
          status: asset.status,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...deleted,
      isActive: false,
    };
  }

  async submitAsset(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AssetResponse> {
    const asset = await assetRepository.findById(id, false);
    
    if (!asset) {
      throw new NotFoundError('Asset not found');
    }

    if (!asset.isActive) {
      throw new ConflictError('Cannot submit deleted asset');
    }

    if (asset.status === 'Submitted') {
      throw new ConflictError('Asset is already submitted');
    }

    if (asset.status === 'Cancelled') {
      throw new ConflictError('Cannot submit cancelled asset');
    }

    // Create GL entries for asset purchase
    // Note: In a real implementation, you would need to get the fixed asset account from asset category
    // For now, we'll skip GL entry creation as it requires asset category configuration
    // await this.createGLEntries(asset);

    // Update status to Submitted
    const submitted = await assetRepository.submit(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'SUBMIT',
        entityType: 'Asset',
        entityId: id,
        description: `Submitted asset: ${asset.assetName}`,
        currentData: {
          assetName: asset.assetName,
          totalAssetCost: asset.totalAssetCost,
          status: 'Submitted',
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...submitted,
      isActive: submitted.isActive ?? true,
    };
  }

  /**
   * Calculate asset depreciation
   * Uses business logic to calculate depreciation
   */
  calculateDepreciation(
    assetValue: number,
    depreciationRate: number,
    numberOfPeriods: number
  ): {
    depreciationPerPeriod: number;
    totalDepreciation: number;
    bookValue: number;
  } {
    return assetBusinessLogic.calculateDepreciation(assetValue, depreciationRate, numberOfPeriods);
  }

  /**
   * Update asset status based on depreciation
   * Uses business logic to determine status
   */
  updateAssetStatus(
    bookValue: number,
    originalValue: number
  ): string {
    return assetBusinessLogic.updateAssetStatus(bookValue, originalValue);
  }

  /**
   * Process asset disposal
   * Uses business logic to calculate gain/loss
   */
  processAssetDisposal(
    assetValue: number,
    disposalAmount: number
  ): {
    gainOrLoss: number;
    isGain: boolean;
  } {
    return assetBusinessLogic.processAssetDisposal(assetValue, disposalAmount);
  }

  async cancelAsset(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AssetResponse> {
    const asset = await assetRepository.findById(id, false);
    
    if (!asset) {
      throw new NotFoundError('Asset not found');
    }

    if (asset.status !== 'Submitted') {
      throw new ConflictError('Only submitted assets can be cancelled');
    }

    // Cancel GL entries if any
    await glEntryService.cancelGLEntries('Asset', id);

    // Update status to Cancelled
    const cancelled = await assetRepository.cancel(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CANCEL',
        entityType: 'Asset',
        entityId: id,
        description: `Cancelled asset: ${asset.assetName}`,
        currentData: {
          assetName: asset.assetName,
          totalAssetCost: asset.totalAssetCost,
          status: 'Cancelled',
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...cancelled,
      isActive: cancelled.isActive ?? true,
    };
  }
}

export const assetService = new AssetService();

