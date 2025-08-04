
import { db } from '../db';
import { transactionsTable } from '../db/schema';
import { type Transaction } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getTransactions(sellerId?: number): Promise<Transaction[]> {
  try {
    // Build query with conditional filtering
    const baseQuery = db.select()
      .from(transactionsTable)
      .orderBy(desc(transactionsTable.created_at));

    const results = sellerId !== undefined
      ? await baseQuery.where(eq(transactionsTable.seller_id, sellerId)).execute()
      : await baseQuery.execute();

    // Convert numeric fields back to numbers
    return results.map(transaction => ({
      ...transaction,
      total_amount: parseFloat(transaction.total_amount)
    }));
  } catch (error) {
    console.error('Failed to fetch transactions:', error);
    throw error;
  }
}
