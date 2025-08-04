
import { db } from '../db';
import { inventoryTable } from '../db/schema';
import { type Inventory } from '../schema';

export const getInventory = async (): Promise<Inventory[]> => {
  try {
    const results = await db.select()
      .from(inventoryTable)
      .execute();

    // Return results directly - inventory table has no numeric columns that need conversion
    return results;
  } catch (error) {
    console.error('Failed to fetch inventory:', error);
    throw error;
  }
};
