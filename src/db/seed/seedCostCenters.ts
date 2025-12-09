import { db } from '../../config/database';
import { costCenters, companies } from '../schema';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';

async function seedCostCenters() {
  console.log('🏢 Starting cost centers seed...');

  try {
    // Get companies
    const existingCompanies = await db.select().from(companies).limit(5);

    if (existingCompanies.length === 0) {
      console.log('⚠️  No companies found. Please run company seed script first.');
      return;
    }

    const company = existingCompanies[0];

    // Generate cost centers
    const costCenterData = [
      {
        name: 'Sales Department',
        costCenterNumber: 'CC-001',
        companyId: company.id,
        isGroup: false,
        disabled: false,
      },
      {
        name: 'IT Department',
        costCenterNumber: 'CC-002',
        companyId: company.id,
        isGroup: false,
        disabled: false,
      },
      {
        name: 'Marketing Department',
        costCenterNumber: 'CC-003',
        companyId: company.id,
        isGroup: false,
        disabled: false,
      },
      {
        name: 'HR Department',
        costCenterNumber: 'CC-004',
        companyId: company.id,
        isGroup: false,
        disabled: false,
      },
      {
        name: 'Finance Department',
        costCenterNumber: 'CC-005',
        companyId: company.id,
        isGroup: false,
        disabled: false,
      },
      {
        name: 'Operations Department',
        costCenterNumber: 'CC-006',
        companyId: company.id,
        isGroup: false,
        disabled: false,
      },
      {
        name: 'Research & Development',
        costCenterNumber: 'CC-007',
        companyId: company.id,
        isGroup: false,
        disabled: false,
      },
      {
        name: 'Customer Support',
        costCenterNumber: 'CC-008',
        companyId: company.id,
        isGroup: false,
        disabled: false,
      },
    ];

    // Check if cost centers already exist for this company
    const existingCostCenters = await db
      .select()
      .from(costCenters)
      .where(eq(costCenters.companyId, company.id))
      .limit(1);

    if (existingCostCenters.length > 0) {
      console.log(`⚠️  Cost centers already exist for company ${company.name}. Skipping seed.`);
      process.exit(0);
    }

    // Insert cost centers
    const createdCostCenters = [];
    for (const costCenterFields of costCenterData) {
      const [costCenter] = await db
        .insert(costCenters)
        .values({
          id: createId(),
          ...costCenterFields,
        })
        .returning();

      createdCostCenters.push(costCenter);
    }

    console.log(`✅ Created ${createdCostCenters.length} cost centers for ${company.name}`);
    console.log(`\n✅ Cost centers seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding cost centers:', error);
    process.exit(1);
  }
}

seedCostCenters();

