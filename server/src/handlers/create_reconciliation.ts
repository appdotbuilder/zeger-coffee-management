
import { db } from '../db';
import { dailyReconciliationsTable, transactionsTable, usersTable } from '../db/schema';
import { type CreateReconciliationInput, type DailyReconciliation } from '../schema';
import { eq, and, gte, lt, sum, count } from 'drizzle-orm';

export async function createReconciliation(riderId: number, input: CreateReconciliationInput): Promise<DailyReconciliation> {
  try {
    // Verify rider exists and is a mobile rider
    const rider = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, riderId))
      .execute();

    if (rider.length === 0) {
      throw new Error('Rider not found');
    }

    if (rider[0].role !== 'mobile_rider') {
      throw new Error('Only mobile riders can create reconciliations');
    }

    // Calculate start and end of today for the rider
    const reconciliationDate = new Date();
    const startOfDay = new Date(reconciliationDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(reconciliationDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Calculate today's sales data for this rider
    const salesData = await db.select({
      total_amount: sum(transactionsTable.total_amount),
      transaction_count: count(transactionsTable.id)
    })
      .from(transactionsTable)
      .where(
        and(
          eq(transactionsTable.seller_id, riderId),
          gte(transactionsTable.created_at, startOfDay),
          lt(transactionsTable.created_at, endOfDay)
        )
      )
      .execute();

    const totalSalesAmount = salesData[0]?.total_amount ? parseFloat(salesData[0].total_amount) : 0;
    const totalTransactions = salesData[0]?.transaction_count || 0;

    // Insert reconciliation record
    const result = await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: riderId,
        reconciliation_date: reconciliationDate,
        total_sales_amount: totalSalesAmount.toString(),
        total_transactions: totalTransactions,
        stock_photo_url: input.stock_photo_url,
        cash_photo_url: input.cash_photo_url,
        notes: input.notes ?? null,
        status: 'pending'
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const reconciliation = result[0];
    return {
      ...reconciliation,
      total_sales_amount: parseFloat(reconciliation.total_sales_amount)
    };
  } catch (error) {
    console.error('Reconciliation creation failed:', error);
    throw error;
  }
}
