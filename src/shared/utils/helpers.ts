export const paginate = <T>(
  data: T[],
  page: number = 1,
  limit: number = 10
) => {
  const offset = (page - 1) * limit;
  const paginatedData = data.slice(offset, offset + limit);
  const total = data.length;
  const totalPages = Math.ceil(total / limit);

  return {
    data: paginatedData,
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
};

export const generateNamingSeries = (prefix: string, number: number): string => {
  return `${prefix}-${String(number).padStart(6, '0')}`;
};

export const calculateDebitCredit = (entries: Array<{ debit: number; credit: number }>) => {
  const totalDebit = entries.reduce((sum, entry) => sum + (entry.debit || 0), 0);
  const totalCredit = entries.reduce((sum, entry) => sum + (entry.credit || 0), 0);
  const difference = totalDebit - totalCredit;

  return {
    totalDebit,
    totalCredit,
    difference,
    isBalanced: Math.abs(difference) < 0.01, // Allow small floating point differences
  };
};

export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
};

export const roundTo = (value: number, decimals: number = 2): number => {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
};

