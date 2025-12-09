import { db } from '../../config/database';
import { assets, companies, accounts } from '../schema';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';

async function seedAssets() {
  console.log('🏢 Starting assets seed...');

  try {
    // Get company and accounts
    const existingCompanies = await db.select().from(companies).limit(1);
    const existingAccounts = await db.select().from(accounts).limit(20);

    if (existingCompanies.length === 0) {
      console.log('⚠️  No companies found. Please run the main seed script first.');
      return;
    }

    if (existingAccounts.length === 0) {
      console.log('⚠️  No accounts found. Please run the main seed script first.');
      return;
    }

    const company = existingCompanies[0];

    const today = new Date();
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    const lastYear = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);
    const nextYear = new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000);

    // Generate assets
    const assetData = [
      {
        namingSeries: 'AST-',
        itemCode: 'ITEM-AST-001',
        itemName: 'Laptop Computer',
        assetName: 'Dell Laptop - Office Use',
        assetCategory: 'IT Equipment',
        companyId: company.id,
        location: 'Main Office',
        status: 'Submitted',
        assetOwner: 'Company',
        purchaseDate: new Date(lastMonth.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        availableForUseDate: new Date(lastMonth.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        netPurchaseAmount: '1200.00',
        purchaseAmount: '1200.00',
        additionalAssetCost: '100.00',
        totalAssetCost: '1300.00',
        assetQuantity: 1,
        calculateDepreciation: true,
        depreciationMethod: 'Straight Line',
        frequencyOfDepreciation: 12,
        totalNumberOfDepreciations: 36,
        nextDepreciationDate: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        valueAfterDepreciation: '866.67',
        openingAccumulatedDepreciation: '0.00',
        openingNumberOfBookedDepreciations: 0,
        isFullyDepreciated: false,
        maintenanceRequired: true,
        remarks: 'Laptop for office staff use',
        isActive: true,
      },
      {
        namingSeries: 'AST-',
        itemCode: 'ITEM-AST-002',
        itemName: 'Office Desk',
        assetName: 'Executive Office Desk',
        assetCategory: 'Furniture',
        companyId: company.id,
        location: 'Main Office',
        status: 'Submitted',
        assetOwner: 'Company',
        purchaseDate: new Date(lastMonth.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        availableForUseDate: new Date(lastMonth.getTime() + 12 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        netPurchaseAmount: '800.00',
        purchaseAmount: '800.00',
        additionalAssetCost: '50.00',
        totalAssetCost: '850.00',
        assetQuantity: 1,
        calculateDepreciation: true,
        depreciationMethod: 'Straight Line',
        frequencyOfDepreciation: 12,
        totalNumberOfDepreciations: 60,
        nextDepreciationDate: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        valueAfterDepreciation: '835.83',
        openingAccumulatedDepreciation: '0.00',
        openingNumberOfBookedDepreciations: 0,
        isFullyDepreciated: false,
        maintenanceRequired: false,
        remarks: 'Executive desk for management',
        isActive: true,
      },
      {
        namingSeries: 'AST-',
        itemCode: 'ITEM-AST-003',
        itemName: 'Company Vehicle',
        assetName: 'Company Car - Toyota Camry',
        assetCategory: 'Vehicles',
        companyId: company.id,
        location: 'Fleet',
        status: 'Submitted',
        assetOwner: 'Company',
        purchaseDate: new Date(lastYear.getTime() + 100 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        availableForUseDate: new Date(lastYear.getTime() + 102 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        netPurchaseAmount: '25000.00',
        purchaseAmount: '25000.00',
        additionalAssetCost: '2000.00',
        totalAssetCost: '27000.00',
        assetQuantity: 1,
        calculateDepreciation: true,
        depreciationMethod: 'Straight Line',
        frequencyOfDepreciation: 12,
        totalNumberOfDepreciations: 60,
        nextDepreciationDate: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        valueAfterDepreciation: '21600.00',
        openingAccumulatedDepreciation: '5400.00',
        openingNumberOfBookedDepreciations: 12,
        isFullyDepreciated: false,
        maintenanceRequired: true,
        policyNumber: 'INS-2024-001',
        insurer: 'ABC Insurance Co',
        insuredValue: '25000.00',
        insuranceStartDate: new Date(lastYear.getTime() + 100 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        insuranceEndDate: new Date(nextYear.getTime() + 100 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        remarks: 'Company vehicle for business use',
        isActive: true,
      },
      {
        namingSeries: 'AST-',
        itemCode: 'ITEM-AST-004',
        itemName: 'Server Equipment',
        assetName: 'Enterprise Server - Dell PowerEdge',
        assetCategory: 'IT Equipment',
        companyId: company.id,
        location: 'Data Center',
        status: 'Draft',
        assetOwner: 'Company',
        purchaseDate: new Date(lastWeek.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        availableForUseDate: new Date(lastWeek.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        netPurchaseAmount: '15000.00',
        purchaseAmount: '15000.00',
        additionalAssetCost: '1500.00',
        totalAssetCost: '16500.00',
        assetQuantity: 1,
        calculateDepreciation: true,
        depreciationMethod: 'Double Declining Balance',
        frequencyOfDepreciation: 12,
        totalNumberOfDepreciations: 36,
        nextDepreciationDate: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        valueAfterDepreciation: '16500.00',
        openingAccumulatedDepreciation: '0.00',
        openingNumberOfBookedDepreciations: 0,
        isFullyDepreciated: false,
        maintenanceRequired: true,
        remarks: 'New server for data center',
        isActive: true,
      },
      {
        namingSeries: 'AST-',
        itemCode: 'ITEM-AST-005',
        itemName: 'Office Printer',
        assetName: 'HP LaserJet Printer',
        assetCategory: 'IT Equipment',
        companyId: company.id,
        location: 'Main Office',
        status: 'Submitted',
        assetOwner: 'Company',
        purchaseDate: new Date(lastMonth.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        availableForUseDate: new Date(lastMonth.getTime() + 16 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        netPurchaseAmount: '500.00',
        purchaseAmount: '500.00',
        additionalAssetCost: '25.00',
        totalAssetCost: '525.00',
        assetQuantity: 1,
        calculateDepreciation: true,
        depreciationMethod: 'Straight Line',
        frequencyOfDepreciation: 12,
        totalNumberOfDepreciations: 36,
        nextDepreciationDate: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        valueAfterDepreciation: '350.00',
        openingAccumulatedDepreciation: '175.00',
        openingNumberOfBookedDepreciations: 12,
        isFullyDepreciated: false,
        maintenanceRequired: true,
        remarks: 'Office printer for daily use',
        isActive: true,
      },
      {
        namingSeries: 'AST-',
        itemCode: 'ITEM-AST-006',
        itemName: 'Office Building',
        assetName: 'Main Office Building',
        assetCategory: 'Real Estate',
        companyId: company.id,
        location: 'Downtown',
        status: 'Submitted',
        assetOwner: 'Company',
        purchaseDate: new Date(lastYear.getTime() + 200 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        availableForUseDate: new Date(lastYear.getTime() + 210 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        netPurchaseAmount: '500000.00',
        purchaseAmount: '500000.00',
        additionalAssetCost: '50000.00',
        totalAssetCost: '550000.00',
        assetQuantity: 1,
        calculateDepreciation: true,
        depreciationMethod: 'Straight Line',
        frequencyOfDepreciation: 12,
        totalNumberOfDepreciations: 300,
        nextDepreciationDate: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        valueAfterDepreciation: '528000.00',
        openingAccumulatedDepreciation: '22000.00',
        openingNumberOfBookedDepreciations: 12,
        isFullyDepreciated: false,
        maintenanceRequired: true,
        policyNumber: 'INS-2023-001',
        insurer: 'XYZ Insurance Co',
        insuredValue: '600000.00',
        insuranceStartDate: new Date(lastYear.getTime() + 200 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        insuranceEndDate: new Date(nextYear.getTime() + 200 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        remarks: 'Main office building - fully owned',
        isActive: true,
      },
    ];

    // Insert assets
    const createdAssets = [];
    for (const assetFields of assetData) {
      const [asset] = await db
        .insert(assets)
        .values({
          id: createId(),
          ...assetFields,
        })
        .returning();

      createdAssets.push(asset);
    }

    console.log(`✅ Created ${createdAssets.length} assets`);
    console.log(`   - IT Equipment: ${assetData.filter(a => a.assetCategory === 'IT Equipment').length}`);
    console.log(`   - Furniture: ${assetData.filter(a => a.assetCategory === 'Furniture').length}`);
    console.log(`   - Vehicles: ${assetData.filter(a => a.assetCategory === 'Vehicles').length}`);
    console.log(`   - Real Estate: ${assetData.filter(a => a.assetCategory === 'Real Estate').length}`);
    console.log(`   - With Depreciation: ${assetData.filter(a => a.calculateDepreciation).length}`);
    console.log(`   - With Insurance: ${assetData.filter(a => a.policyNumber).length}`);
    console.log(`   - Submitted: ${assetData.filter(a => a.status === 'Submitted').length}`);
    console.log(`   - Draft: ${assetData.filter(a => a.status === 'Draft').length}`);

    console.log(`\n✅ Assets seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding assets:', error);
    process.exit(1);
  }
}

seedAssets();

