
import { db } from '../db';
import { stockAssignmentsTable } from '../db/schema';
import { type StockAssignment } from '../schema';
import { eq } from 'drizzle-orm';

export async function getRiderStock(riderId: number): Promise<StockAssignment[]> {
  try {
    const results = await db.select()
      .from(stockAssignmentsTable)
      .where(eq(stockAssignmentsTable.rider_id, riderId))
      .execute();

    return results.map(assignment => ({
      ...assignment,
      // No numeric conversions needed - all fields are integers or enums
    }));
  } catch (error) {
    console.error('Failed to fetch rider stock:', error);
    throw error;
  }
}
