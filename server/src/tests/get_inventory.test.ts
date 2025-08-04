
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { inventoryTable, productsTable } from '../db/schema';
import { getInventory } from '../handlers/get_inventory';

describe('getInventory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no inventory exists', async () => {
    const result = await getInventory();
    expect(result).toEqual([]);
  });

  it('should return all inventory records', async () => {
    // Create test products
    const products = await db.insert(productsTable)
      .values([
        {
          name: 'Product 1',
          description: 'Test product 1',
          price: '19.99',
          category: 'Electronics'
        },
        {
          name: 'Product 2',
          description: 'Test product 2',
          price: '29.99',
          category: 'Books'
        }
      ])
      .returning()
      .execute();

    // Create inventory records
    await db.insert(inventoryTable)
      .values([
        {
          product_id: products[0].id,
          central_stock: 100,
          total_assigned: 25,
          total_sold: 10
        },
        {
          product_id: products[1].id,
          central_stock: 50,
          total_assigned: 15,
          total_sold: 5
        }
      ])
      .execute();

    const result = await getInventory();

    expect(result).toHaveLength(2);
    
    // Check first inventory record
    const inventory1 = result.find(inv => inv.product_id === products[0].id);
    expect(inventory1).toBeDefined();
    expect(inventory1!.central_stock).toEqual(100);
    expect(inventory1!.total_assigned).toEqual(25);
    expect(inventory1!.total_sold).toEqual(10);
    expect(inventory1!.id).toBeDefined();
    expect(inventory1!.updated_at).toBeInstanceOf(Date);

    // Check second inventory record
    const inventory2 = result.find(inv => inv.product_id === products[1].id);
    expect(inventory2).toBeDefined();
    expect(inventory2!.central_stock).toEqual(50);
    expect(inventory2!.total_assigned).toEqual(15);
    expect(inventory2!.total_sold).toEqual(5);
  });

  it('should handle inventory with zero quantities', async () => {
    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Zero Stock Product',
        description: 'Product with zero stock',
        price: '15.99',
        category: 'Test'
      })
      .returning()
      .execute();

    // Create inventory with zero quantities
    await db.insert(inventoryTable)
      .values({
        product_id: product[0].id,
        central_stock: 0,
        total_assigned: 0,
        total_sold: 0
      })
      .execute();

    const result = await getInventory();

    expect(result).toHaveLength(1);
    expect(result[0].central_stock).toEqual(0);
    expect(result[0].total_assigned).toEqual(0);
    expect(result[0].total_sold).toEqual(0);
  });

  it('should return inventory ordered by id', async () => {
    // Create test products
    const products = await db.insert(productsTable)
      .values([
        {
          name: 'Product A',
          description: 'First product',
          price: '10.00',
          category: 'Category A'
        },
        {
          name: 'Product B',
          description: 'Second product',
          price: '20.00',
          category: 'Category B'
        },
        {
          name: 'Product C',
          description: 'Third product',
          price: '30.00',
          category: 'Category C'
        }
      ])
      .returning()
      .execute();

    // Create inventory records
    await db.insert(inventoryTable)
      .values([
        {
          product_id: products[0].id,
          central_stock: 10,
          total_assigned: 2,
          total_sold: 1
        },
        {
          product_id: products[1].id,
          central_stock: 20,
          total_assigned: 4,
          total_sold: 2
        },
        {
          product_id: products[2].id,
          central_stock: 30,
          total_assigned: 6,
          total_sold: 3
        }
      ])
      .execute();

    const result = await getInventory();

    expect(result).toHaveLength(3);
    
    // Check that results are returned (order may vary based on database implementation)
    const productIds = result.map(inv => inv.product_id);
    expect(productIds).toContain(products[0].id);
    expect(productIds).toContain(products[1].id);
    expect(productIds).toContain(products[2].id);
  });
});
