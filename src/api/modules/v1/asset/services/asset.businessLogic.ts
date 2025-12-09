/**
 * Asset Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { roundTo } from '../../../../../shared/utils/helpers';

export class AssetBusinessLogic {
  /**
   * Replicate Frappe's calculate_depreciation()
   * Calculates asset depreciation (simplified version)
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
    const depreciationPerPeriod = (assetValue * depreciationRate) / 100;
    const totalDepreciation = depreciationPerPeriod * numberOfPeriods;
    const bookValue = assetValue - totalDepreciation;

    return {
      depreciationPerPeriod: roundTo(depreciationPerPeriod, 2),
      totalDepreciation: roundTo(totalDepreciation, 2),
      bookValue: roundTo(bookValue, 2),
    };
  }

  /**
   * Replicate Frappe's update_asset_status()
   * Updates asset status based on depreciation
   */
  updateAssetStatus(
    bookValue: number,
    originalValue: number
  ): string {
    if (bookValue <= 0) {
      return 'Fully Depreciated';
    }
    if (bookValue < originalValue * 0.1) {
      return 'Partially Depreciated';
    }
    return 'Active';
  }

  /**
   * Replicate Frappe's process_asset_disposal()
   * Processes asset disposal
   */
  processAssetDisposal(
    assetValue: number,
    disposalAmount: number
  ): {
    gainOrLoss: number;
    isGain: boolean;
  } {
    const gainOrLoss = disposalAmount - assetValue;
    return {
      gainOrLoss: roundTo(gainOrLoss, 2),
      isGain: gainOrLoss > 0,
    };
  }
}

export const assetBusinessLogic = new AssetBusinessLogic();

