
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  usersTable, 
  productsTable, 
  customersTable, 
  stockAssignmentsTable, 
  inventoryTable,
  transactionsTable,
  transactionItemsTable
} from '../db/schema';
import { type CreateTransactionInput } from '../schema';
import { createTransaction } from '../handlers/create_transaction';
import { eq, and } from 'drizzle-orm';

describe('createTransaction', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let riderId: number;
  let customerId: number;
  let productId1: number;
  let productId2: number;

  beforeEach(async () => {
    // Create test rider
    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hash123',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '1234567890'
      })
      .returning()
      .execute();
    riderId = rider[0].id;

    // Create test customer
    const customer = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '0987654321',
        email: 'test@example.com',
        loyalty_points: 50
      })
      .returning()
      .execute();
    customerId = customer[0].id;

    // Create test products
    const product1 = await db.insert(productsTable)
      .values({
        name: 'Product 1',
        description: 'Test product 1',
        price: '10.50',
        category: 'test'
      })
      .returning()
      .execute();
    productId1 = product1[0].id;

    const product2 = await db.insert(productsTable)
      .values({
        name: 'Product 2',
        description: 'Test product 2',
        price: '25.00',
        category: 'test'
      })
      .returning()
      .execute();
    productId2 = product2[0].id;

    // Create inventory records
    await db.insert(inventoryTable)
      .values([
        {
          product_id: productId1,
          central_stock: 100,
          total_assigned: 50,
          total_sold: 0
        },
        {
          product_id: productId2,
          central_stock: 100,
          total_assigned: 30,
          total_sold: 0
        }
      ])
      .execute();

    // Create stock assignments
    await db.insert(stockAssignmentsTable)
      .values([
        {
          rider_id: riderId,
          product_id: productId1,
          assigned_quantity: 20,
          remaining_quantity: 20,
          status: 'assigned',
          assignment_date: new Date()
        },
        {
          rider_id: riderId,
          product_id: productId2,
          assigned_quantity: 15,
          remaining_quantity: 15,
          status: 'assigned',
          assignment_date: new Date()
        }
      ])
      .execute();
  });

  const testInput: CreateTransactionInput = {
    customer_id: 0, // Will be set in tests
    items: [
      { product_id: 0, quantity: 2 }, // Will be set in tests
      { product_id: 0, quantity: 1 }  // Will be set in tests
    ],
    loyalty_points_used: 0
  };

  it('should create a transaction with customer', async () => {
    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: productId1, quantity: 2 },
        { product_id: productId2, quantity: 1 }
      ]
    };

    const result = await createTransaction(riderId, input);

    // Verify transaction details
    expect(result.customer_id).toEqual(customerId);
    expect(result.seller_id).toEqual(riderId);
    expect(result.total_amount).toEqual(46.00); // (10.50 * 2) + (25.00 * 1)
    expect(result.transaction_type).toEqual('sale');
    expect(result.loyalty_points_earned).toEqual(46); // 1 point per dollar
    expect(result.loyalty_points_used).toEqual(0);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create transaction items correctly', async () => {
    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: productId1, quantity: 2 },
        { product_id: productId2, quantity: 1 }
      ]
    };

    const result = await createTransaction(riderId, input);

    const items = await db.select()
      .from(transactionItemsTable)
      .where(eq(transactionItemsTable.transaction_id, result.id))
      .execute();

    expect(items).toHaveLength(2);
    
    const item1 = items.find(item => item.product_id === productId1);
    const item2 = items.find(item => item.product_id === productId2);

    expect(item1).toBeDefined();
    expect(parseFloat(item1!.unit_price)).toEqual(10.50);
    expect(item1!.quantity).toEqual(2);
    expect(parseFloat(item1!.subtotal)).toEqual(21.00);

    expect(item2).toBeDefined();
    expect(parseFloat(item2!.unit_price)).toEqual(25.00);
    expect(item2!.quantity).toEqual(1);
    expect(parseFloat(item2!.subtotal)).toEqual(25.00);
  });

  it('should update stock assignments', async () => {
    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: productId1, quantity: 3 },
        { product_id: productId2, quantity: 2 }
      ]
    };

    await createTransaction(riderId, input);

    const stockAssignments = await db.select()
      .from(stockAssignmentsTable)
      .where(eq(stockAssignmentsTable.rider_id, riderId))
      .execute();

    const assignment1 = stockAssignments.find(sa => sa.product_id === productId1);
    const assignment2 = stockAssignments.find(sa => sa.product_id === productId2);

    expect(assignment1!.remaining_quantity).toEqual(17); // 20 - 3
    expect(assignment2!.remaining_quantity).toEqual(13); // 15 - 2
  });

  it('should update inventory totals', async () => {
    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: productId1, quantity: 5 }
      ]
    };

    await createTransaction(riderId, input);

    const inventory = await db.select()
      .from(inventoryTable)
      .where(eq(inventoryTable.product_id, productId1))
      .execute();

    expect(inventory[0].total_sold).toEqual(5);
  });

  it('should handle loyalty points correctly', async () => {
    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: productId1, quantity: 1 } // $10.50
      ],
      loyalty_points_used: 10
    };

    const result = await createTransaction(riderId, input);

    expect(result.loyalty_points_used).toEqual(10);
    expect(result.loyalty_points_earned).toEqual(10); // Floor of 10.50

    // Check customer points updated
    const customer = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, customerId))
      .execute();

    expect(customer[0].loyalty_points).toEqual(50); // 50 - 10 + 10
    expect(parseFloat(customer[0].total_purchases)).toEqual(10.50);
  });

  it('should create transaction without customer', async () => {
    const input = {
      items: [
        { product_id: productId1, quantity: 1 }
      ]
    };

    const result = await createTransaction(riderId, input);

    expect(result.customer_id).toBeNull();
    expect(result.seller_id).toEqual(riderId);
    expect(result.total_amount).toEqual(10.50);
    expect(result.loyalty_points_earned).toEqual(0);
    expect(result.loyalty_points_used).toEqual(0);
  });

  it('should reject transaction with insufficient stock', async () => {
    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: productId1, quantity: 25 } // More than remaining 20
      ]
    };

    await expect(createTransaction(riderId, input)).rejects.toThrow(/insufficient stock/i);
  });

  it('should reject transaction with insufficient loyalty points', async () => {
    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: productId1, quantity: 1 }
      ],
      loyalty_points_used: 100 // Customer only has 50
    };

    await expect(createTransaction(riderId, input)).rejects.toThrow(/insufficient loyalty points/i);
  });

  it('should reject transaction with invalid product', async () => {
    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: 99999, quantity: 1 }
      ]
    };

    await expect(createTransaction(riderId, input)).rejects.toThrow(/product.*not found/i);
  });

  it('should reject transaction from non-mobile rider', async () => {
    // Create central manager
    const manager = await db.insert(usersTable)
      .values({
        username: 'manager1',
        password_hash: 'hash123',
        full_name: 'Test Manager',
        role: 'central_manager'
      })
      .returning()
      .execute();

    const input = {
      ...testInput,
      customer_id: customerId,
      items: [
        { product_id: productId1, quantity: 1 }
      ]
    };

    await expect(createTransaction(manager[0].id, input)).rejects.toThrow(/seller not found or not a mobile rider/i);
  });
});
