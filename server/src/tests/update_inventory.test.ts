
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, inventoryTable } from '../db/schema';
import { type UpdateInventoryInput } from '../schema';
import { updateInventory } from '../handlers/update_inventory';
import { eq } from 'drizzle-orm';

describe('updateInventory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testProductId: number;

  beforeEach(async () => {
    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        description: 'A product for testing',
        price: '19.99',
        category: 'Electronics'
      })
      .returning()
      .execute();

    testProductId = product[0].id;
  });

  it('should create new inventory record when none exists', async () => {
    const input: UpdateInventoryInput = {
      product_id: testProductId,
      quantity_change: 100
    };

    const result = await updateInventory(input);

    expect(result.product_id).toEqual(testProductId);
    expect(result.central_stock).toEqual(100);
    expect(result.total_assigned).toEqual(0);
    expect(result.total_sold).toEqual(0);
    expect(result.id).toBeDefined();
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update existing inventory record', async () => {
    // Create initial inventory record
    await db.insert(inventoryTable)
      .values({
        product_id: testProductId,
        central_stock: 50,
        total_assigned: 10,
        total_sold: 5
      })
      .execute();

    const input: UpdateInventoryInput = {
      product_id: testProductId,
      quantity_change: 25
    };

    const result = await updateInventory(input);

    expect(result.product_id).toEqual(testProductId);
    expect(result.central_stock).toEqual(75); // 50 + 25
    expect(result.total_assigned).toEqual(10); // Unchanged
    expect(result.total_sold).toEqual(5); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should handle negative quantity changes', async () => {
    // Create initial inventory record with sufficient stock
    await db.insert(inventoryTable)
      .values({
        product_id: testProductId,
        central_stock: 100,
        total_assigned: 0,
        total_sold: 0
      })
      .execute();

    const input: UpdateInventoryInput = {
      product_id: testProductId,
      quantity_change: -30
    };

    const result = await updateInventory(input);

    expect(result.central_stock).toEqual(70); // 100 - 30
  });

  it('should prevent central stock from going negative', async () => {
    // Create initial inventory record
    await db.insert(inventoryTable)
      .values({
        product_id: testProductId,
        central_stock: 20,
        total_assigned: 0,
        total_sold: 0
      })
      .execute();

    const input: UpdateInventoryInput = {
      product_id: testProductId,
      quantity_change: -50 // Trying to remove more than available
    };

    await expect(updateInventory(input)).rejects.toThrow(/insufficient stock/i);
  });

  it('should prevent negative starting stock for new inventory', async () => {
    const input: UpdateInventoryInput = {
      product_id: testProductId,
      quantity_change: -10 // Negative starting stock
    };

    const result = await updateInventory(input);

    expect(result.central_stock).toEqual(0); // Should be clamped to 0
  });

  it('should throw error for non-existent product', async () => {
    const input: UpdateInventoryInput = {
      product_id: 99999, // Non-existent product
      quantity_change: 100
    };

    await expect(updateInventory(input)).rejects.toThrow(/product.*not found/i);
  });

  it('should save changes to database', async () => {
    const input: UpdateInventoryInput = {
      product_id: testProductId,
      quantity_change: 150
    };

    const result = await updateInventory(input);

    // Verify in database
    const inventory = await db.select()
      .from(inventoryTable)
      .where(eq(inventoryTable.product_id, testProductId))
      .execute();

    expect(inventory).toHaveLength(1);
    expect(inventory[0].central_stock).toEqual(150);
    expect(inventory[0].product_id).toEqual(testProductId);
    expect(inventory[0].id).toEqual(result.id);
  });
});
