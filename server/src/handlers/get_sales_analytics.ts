
import { db } from '../db';
import { transactionsTable, transactionItemsTable, productsTable, customersTable } from '../db/schema';
import { type SalesAnalytics } from '../schema';
import { and, gte, lte, eq, desc, sum, count, sql } from 'drizzle-orm';

export async function getSalesAnalytics(startDate: Date, endDate: Date): Promise<SalesAnalytics> {
  try {
    // Get total sales and transaction count
    const salesSummary = await db
      .select({
        total_sales: sum(transactionsTable.total_amount),
        total_transactions: count(transactionsTable.id)
      })
      .from(transactionsTable)
      .where(
        and(
          gte(transactionsTable.created_at, startDate),
          lte(transactionsTable.created_at, endDate),
          eq(transactionsTable.transaction_type, 'sale')
        )
      )
      .execute();

    // Get best-selling product (by total quantity sold)
    const bestSellingProduct = await db
      .select({
        product_name: productsTable.name,
        total_quantity: sum(transactionItemsTable.quantity)
      })
      .from(transactionItemsTable)
      .innerJoin(transactionsTable, eq(transactionItemsTable.transaction_id, transactionsTable.id))
      .innerJoin(productsTable, eq(transactionItemsTable.product_id, productsTable.id))
      .where(
        and(
          gte(transactionsTable.created_at, startDate),
          lte(transactionsTable.created_at, endDate),
          eq(transactionsTable.transaction_type, 'sale')
        )
      )
      .groupBy(productsTable.id, productsTable.name)
      .orderBy(desc(sql`sum(${transactionItemsTable.quantity})`))
      .limit(1)
      .execute();

    // Get top customer (by total purchase amount)
    const topCustomer = await db
      .select({
        customer_name: customersTable.name,
        total_spent: sum(transactionsTable.total_amount)
      })
      .from(transactionsTable)
      .innerJoin(customersTable, eq(transactionsTable.customer_id, customersTable.id))
      .where(
        and(
          gte(transactionsTable.created_at, startDate),
          lte(transactionsTable.created_at, endDate),
          eq(transactionsTable.transaction_type, 'sale')
        )
      )
      .groupBy(customersTable.id, customersTable.name)
      .orderBy(desc(sql`sum(${transactionsTable.total_amount})`))
      .limit(1)
      .execute();

    return {
      total_sales: salesSummary[0]?.total_sales ? parseFloat(salesSummary[0].total_sales) : 0,
      total_transactions: salesSummary[0]?.total_transactions || 0,
      best_selling_product: bestSellingProduct[0]?.product_name || null,
      top_customer: topCustomer[0]?.customer_name || null,
      period_start: startDate,
      period_end: endDate
    };
  } catch (error) {
    console.error('Sales analytics query failed:', error);
    throw error;
  }
}
