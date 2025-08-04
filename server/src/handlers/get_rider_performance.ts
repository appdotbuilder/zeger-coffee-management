
import { db } from '../db';
import { usersTable, transactionsTable, stockAssignmentsTable, productsTable, dailyReconciliationsTable } from '../db/schema';
import { type RiderPerformance } from '../schema';
import { eq, and, gte, lte, sum, count, sql } from 'drizzle-orm';

export async function getRiderPerformance(startDate: Date, endDate: Date): Promise<RiderPerformance[]> {
  try {
    // Get all mobile riders
    const riders = await db.select()
      .from(usersTable)
      .where(and(
        eq(usersTable.role, 'mobile_rider'),
        eq(usersTable.is_active, true)
      ))
      .execute();

    const performance: RiderPerformance[] = [];

    for (const rider of riders) {
      // Get sales performance
      const salesQuery = await db.select({
        total_sales: sum(transactionsTable.total_amount),
        total_transactions: count(transactionsTable.id)
      })
      .from(transactionsTable)
      .where(and(
        eq(transactionsTable.seller_id, rider.id),
        gte(transactionsTable.created_at, startDate),
        lte(transactionsTable.created_at, endDate),
        eq(transactionsTable.transaction_type, 'sale')
      ))
      .execute();

      // Get assigned stock value
      const stockQuery = await db.select({
        assigned_stock_value: sql<string>`COALESCE(SUM(${stockAssignmentsTable.assigned_quantity} * ${productsTable.price}), 0)`
      })
      .from(stockAssignmentsTable)
      .innerJoin(productsTable, eq(stockAssignmentsTable.product_id, productsTable.id))
      .where(and(
        eq(stockAssignmentsTable.rider_id, rider.id),
        gte(stockAssignmentsTable.assignment_date, startDate),
        lte(stockAssignmentsTable.assignment_date, endDate)
      ))
      .execute();

      // Get reconciliation data
      const reconciliationQuery = await db.select({
        total_reconciliations: count(dailyReconciliationsTable.id),
        approved_reconciliations: sql<string>`COALESCE(SUM(CASE WHEN ${dailyReconciliationsTable.status} = 'approved' THEN 1 ELSE 0 END), 0)`
      })
      .from(dailyReconciliationsTable)
      .where(and(
        eq(dailyReconciliationsTable.rider_id, rider.id),
        gte(dailyReconciliationsTable.reconciliation_date, startDate),
        lte(dailyReconciliationsTable.reconciliation_date, endDate)
      ))
      .execute();

      const sales = salesQuery[0];
      const stock = stockQuery[0];
      const reconciliation = reconciliationQuery[0];

      const totalSales = sales.total_sales ? parseFloat(sales.total_sales) : 0;
      const totalTransactions = sales.total_transactions || 0;
      const assignedStockValue = parseFloat(stock.assigned_stock_value);
      const totalReconciliations = reconciliation.total_reconciliations || 0;
      const approvedReconciliations = parseInt(reconciliation.approved_reconciliations) || 0;
      const reconciliationRate = totalReconciliations > 0 
        ? approvedReconciliations / totalReconciliations 
        : 0;

      performance.push({
        rider_id: rider.id,
        rider_name: rider.full_name,
        total_sales: totalSales,
        total_transactions: totalTransactions,
        assigned_stock_value: assignedStockValue,
        reconciliation_rate: reconciliationRate,
        period_start: startDate,
        period_end: endDate
      });
    }

    return performance;
  } catch (error) {
    console.error('Failed to get rider performance:', error);
    throw error;
  }
}
