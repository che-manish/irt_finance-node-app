import { Asset } from '../../../../../db/schema';

export interface CreateAssetDto {
  namingSeries?: string;
  itemCode: string;
  itemName?: string;
  assetName: string;
  assetCategory?: string;
  companyId: string;
  location?: string;
  assetOwner?: string; // Company, Supplier, Customer
  assetOwnerCompany?: string;
  supplier?: string;
  customer?: string;
  custodian?: string;
  costCenterId?: string;
  department?: string;
  purchaseDate: string;
  availableForUseDate?: string;
  purchaseInvoice?: string;
  purchaseInvoiceItem?: string;
  purchaseReceipt?: string;
  purchaseReceiptItem?: string;
  netPurchaseAmount: number;
  additionalAssetCost?: number;
  assetQuantity?: number;
  calculateDepreciation?: boolean;
  depreciationMethod?: string; // Straight Line, Double Declining Balance, Manual
  frequencyOfDepreciation?: number; // Months
  totalNumberOfDepreciations?: number;
  openingAccumulatedDepreciation?: number;
  openingNumberOfBookedDepreciations?: number;
  isExistingAsset?: boolean;
  isCompositeAsset?: boolean;
  isCompositeComponent?: boolean;
  policyNumber?: string;
  insurer?: string;
  insuredValue?: number;
  insuranceStartDate?: string;
  insuranceEndDate?: string;
  maintenanceRequired?: boolean;
  remarks?: string;
}

export interface UpdateAssetDto extends Partial<CreateAssetDto> {
  status?: string;
}

export interface AssetResponse extends Asset {
  // Additional computed fields can be added here
}

