
import { db } from '../db';
import { dailyReconciliationsTable } from '../db/schema';
import { type DailyReconciliation } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getReconciliations(riderId?: number): Promise<DailyReconciliation[]> {
  try {
    // Build query with conditional where clause
    const baseQuery = db.select()
      .from(dailyReconciliationsTable);

    const query = riderId !== undefined
      ? baseQuery.where(eq(dailyReconciliationsTable.rider_id, riderId))
      : baseQuery;

    const results = await query
      .orderBy(desc(dailyReconciliationsTable.created_at))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(result => ({
      ...result,
      total_sales_amount: parseFloat(result.total_sales_amount)
    }));
  } catch (error) {
    console.error('Failed to fetch reconciliations:', error);
    throw error;
  }
}
