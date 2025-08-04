
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable } from '../db/schema';
import { type CreateProductInput } from '../schema';
import { getProducts } from '../handlers/get_products';
import { eq } from 'drizzle-orm';

// Test product data
const testProduct1: CreateProductInput = {
  name: 'Test Product 1',
  description: 'First test product',
  price: 19.99,
  category: 'Electronics'
};

const testProduct2: CreateProductInput = {
  name: 'Test Product 2',
  description: 'Second test product',
  price: 29.99,
  category: 'Books'
};

describe('getProducts', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no products exist', async () => {
    const result = await getProducts();
    
    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it('should return all active products', async () => {
    // Create test products
    await db.insert(productsTable)
      .values([
        {
          name: testProduct1.name,
          description: testProduct1.description,
          price: testProduct1.price.toString(),
          category: testProduct1.category
        },
        {
          name: testProduct2.name,
          description: testProduct2.description,
          price: testProduct2.price.toString(),
          category: testProduct2.category
        }
      ])
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(2);
    
    // Check first product
    expect(result[0].name).toEqual('Test Product 1');
    expect(result[0].description).toEqual('First test product');
    expect(result[0].price).toEqual(19.99);
    expect(typeof result[0].price).toBe('number');
    expect(result[0].category).toEqual('Electronics');
    expect(result[0].is_active).toBe(true);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);

    // Check second product
    expect(result[1].name).toEqual('Test Product 2');
    expect(result[1].description).toEqual('Second test product');
    expect(result[1].price).toEqual(29.99);
    expect(typeof result[1].price).toBe('number');
    expect(result[1].category).toEqual('Books');
    expect(result[1].is_active).toBe(true);
  });

  it('should not return inactive products', async () => {
    // Create active and inactive products
    await db.insert(productsTable)
      .values([
        {
          name: 'Active Product',
          description: 'This is active',
          price: '15.99',
          category: 'Active',
          is_active: true
        },
        {
          name: 'Inactive Product',
          description: 'This is inactive',
          price: '25.99',
          category: 'Inactive',
          is_active: false
        }
      ])
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Active Product');
    expect(result[0].is_active).toBe(true);
  });

  it('should convert numeric price correctly', async () => {
    // Create product with decimal price
    await db.insert(productsTable)
      .values({
        name: 'Price Test Product',
        description: 'Testing price conversion',
        price: '123.45',
        category: 'Test'
      })
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    expect(result[0].price).toEqual(123.45);
    expect(typeof result[0].price).toBe('number');
  });

  it('should handle products with null description', async () => {
    // Create product with null description
    await db.insert(productsTable)
      .values({
        name: 'No Description Product',
        description: null,
        price: '9.99',
        category: 'Test'
      })
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('No Description Product');
    expect(result[0].description).toBeNull();
    expect(result[0].price).toEqual(9.99);
  });
});
