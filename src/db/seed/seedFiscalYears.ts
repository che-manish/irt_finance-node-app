import { db } from '../../config/database';
import { fiscalYears, companies } from '../schema';
import { createId } from '@paralleldrive/cuid2';

async function seedFiscalYears() {
  console.log('📅 Starting fiscal years seed...');

  try {
    // Get companies
    const existingCompanies = await db.select().from(companies).limit(1);

    if (existingCompanies.length === 0) {
      console.log('⚠️  No companies found. Please run company seed script first.');
      return;
    }

    const currentYear = new Date().getFullYear();
    const lastYear = currentYear - 1;
    const nextYear = currentYear + 1;

    // Generate fiscal years
    const fiscalYearData = [
      {
        year: String(lastYear),
        yearStartDate: `${lastYear}-01-01`,
        yearEndDate: `${lastYear}-12-31`,
        isClosed: true,
        autoCreatePeriods: true,
      },
      {
        year: String(currentYear),
        yearStartDate: `${currentYear}-01-01`,
        yearEndDate: `${currentYear}-12-31`,
        isClosed: false,
        autoCreatePeriods: true,
      },
      {
        year: String(nextYear),
        yearStartDate: `${nextYear}-01-01`,
        yearEndDate: `${nextYear}-12-31`,
        isClosed: false,
        autoCreatePeriods: true,
      },
    ];

    // Check if fiscal years already exist
    const existingFiscalYears = await db.select().from(fiscalYears).limit(1);

    if (existingFiscalYears.length > 0) {
      console.log('⚠️  Fiscal years already exist. Skipping seed.');
      process.exit(0);
    }

    // Insert fiscal years
    const createdFiscalYears = [];
    for (const fiscalYearFields of fiscalYearData) {
      const [fiscalYear] = await db
        .insert(fiscalYears)
        .values({
          id: createId(),
          ...fiscalYearFields,
        })
        .returning();

      createdFiscalYears.push(fiscalYear);
    }

    console.log(`✅ Created ${createdFiscalYears.length} fiscal years`);
    console.log(`   - ${lastYear}: Closed`);
    console.log(`   - ${currentYear}: Active`);
    console.log(`   - ${nextYear}: Future`);
    console.log(`\n✅ Fiscal years seed completed!`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding fiscal years:', error);
    process.exit(1);
  }
}

seedFiscalYears();

