
import { db } from '../db';
import { dailyReconciliationsTable, stockAssignmentsTable } from '../db/schema';
import { type ApproveReconciliationInput, type DailyReconciliation } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function approveReconciliation(managerId: number, input: ApproveReconciliationInput): Promise<DailyReconciliation> {
  try {
    // First, verify the reconciliation exists and is pending
    const existingReconciliation = await db.select()
      .from(dailyReconciliationsTable)
      .where(eq(dailyReconciliationsTable.id, input.reconciliation_id))
      .execute();

    if (existingReconciliation.length === 0) {
      throw new Error('Reconciliation not found');
    }

    const reconciliation = existingReconciliation[0];
    if (reconciliation.status !== 'pending') {
      throw new Error('Reconciliation is not pending approval');
    }

    // Update reconciliation status
    const updatedReconciliation = await db.update(dailyReconciliationsTable)
      .set({
        status: input.approved ? 'approved' : 'rejected',
        approved_by: managerId,
        approved_at: new Date(),
        notes: input.notes || reconciliation.notes,
        updated_at: new Date()
      })
      .where(eq(dailyReconciliationsTable.id, input.reconciliation_id))
      .returning()
      .execute();

    // If approved, update stock assignments to reconciled status
    if (input.approved) {
      await db.update(stockAssignmentsTable)
        .set({
          status: 'reconciled',
          updated_at: new Date()
        })
        .where(and(
          eq(stockAssignmentsTable.rider_id, reconciliation.rider_id),
          eq(stockAssignmentsTable.status, 'assigned')
        ))
        .execute();
    }

    const result = updatedReconciliation[0];
    
    // Convert numeric fields to numbers
    return {
      ...result,
      total_sales_amount: parseFloat(result.total_sales_amount),
      approved_by: result.approved_by || null,
      approved_at: result.approved_at || null
    };
  } catch (error) {
    console.error('Reconciliation approval failed:', error);
    throw error;
  }
}
