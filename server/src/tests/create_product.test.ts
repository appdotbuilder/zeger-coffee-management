
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, inventoryTable } from '../db/schema';
import { type CreateProductInput } from '../schema';
import { createProduct } from '../handlers/create_product';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateProductInput = {
  name: 'Ethiopian Coffee',
  description: 'Premium single-origin coffee beans',
  price: 25.99,
  category: 'Coffee Beans'
};

describe('createProduct', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a product with all fields', async () => {
    const result = await createProduct(testInput);

    // Basic field validation
    expect(result.name).toEqual('Ethiopian Coffee');
    expect(result.description).toEqual('Premium single-origin coffee beans');
    expect(result.price).toEqual(25.99);
    expect(typeof result.price).toBe('number');
    expect(result.category).toEqual('Coffee Beans');
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a product with null description', async () => {
    const inputWithoutDescription: CreateProductInput = {
      name: 'Black Coffee',
      price: 15.50,
      category: 'Beverages'
    };

    const result = await createProduct(inputWithoutDescription);

    expect(result.name).toEqual('Black Coffee');
    expect(result.description).toBeNull();
    expect(result.price).toEqual(15.50);
    expect(result.category).toEqual('Beverages');
  });

  it('should save product to database', async () => {
    const result = await createProduct(testInput);

    // Query product from database
    const products = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, result.id))
      .execute();

    expect(products).toHaveLength(1);
    expect(products[0].name).toEqual('Ethiopian Coffee');
    expect(products[0].description).toEqual('Premium single-origin coffee beans');
    expect(parseFloat(products[0].price)).toEqual(25.99);
    expect(products[0].category).toEqual('Coffee Beans');
    expect(products[0].is_active).toBe(true);
    expect(products[0].created_at).toBeInstanceOf(Date);
  });

  it('should initialize inventory entry for new product', async () => {
    const result = await createProduct(testInput);

    // Query inventory from database
    const inventory = await db.select()
      .from(inventoryTable)
      .where(eq(inventoryTable.product_id, result.id))
      .execute();

    expect(inventory).toHaveLength(1);
    expect(inventory[0].product_id).toEqual(result.id);
    expect(inventory[0].central_stock).toEqual(0);
    expect(inventory[0].total_assigned).toEqual(0);
    expect(inventory[0].total_sold).toEqual(0);
    expect(inventory[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle decimal prices correctly', async () => {
    const decimalInput: CreateProductInput = {
      name: 'Espresso Blend',
      description: 'Rich espresso coffee',
      price: 29.95,
      category: 'Coffee'
    };

    const result = await createProduct(decimalInput);

    expect(result.price).toEqual(29.95);
    expect(typeof result.price).toBe('number');

    // Verify in database
    const products = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, result.id))
      .execute();

    expect(parseFloat(products[0].price)).toEqual(29.95);
  });
});
