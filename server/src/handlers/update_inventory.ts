
import { db } from '../db';
import { inventoryTable, productsTable } from '../db/schema';
import { type UpdateInventoryInput, type Inventory } from '../schema';
import { eq } from 'drizzle-orm';

export const updateInventory = async (input: UpdateInventoryInput): Promise<Inventory> => {
  try {
    // Verify product exists
    const product = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, input.product_id))
      .execute();

    if (product.length === 0) {
      throw new Error(`Product with id ${input.product_id} not found`);
    }

    // Check if inventory record exists for this product
    const existingInventory = await db.select()
      .from(inventoryTable)
      .where(eq(inventoryTable.product_id, input.product_id))
      .execute();

    if (existingInventory.length === 0) {
      // Create new inventory record if it doesn't exist
      const newInventory = await db.insert(inventoryTable)
        .values({
          product_id: input.product_id,
          central_stock: Math.max(0, input.quantity_change), // Don't allow negative starting stock
          total_assigned: 0,
          total_sold: 0
        })
        .returning()
        .execute();

      return newInventory[0];
    }

    // Update existing inventory record
    const currentInventory = existingInventory[0];
    const newCentralStock = currentInventory.central_stock + input.quantity_change;

    // Don't allow central stock to go negative
    if (newCentralStock < 0) {
      throw new Error(`Insufficient stock. Current stock: ${currentInventory.central_stock}, requested change: ${input.quantity_change}`);
    }

    const updatedInventory = await db.update(inventoryTable)
      .set({
        central_stock: newCentralStock,
        updated_at: new Date()
      })
      .where(eq(inventoryTable.product_id, input.product_id))
      .returning()
      .execute();

    return updatedInventory[0];
  } catch (error) {
    console.error('Inventory update failed:', error);
    throw error;
  }
};
