
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable, inventoryTable, stockAssignmentsTable } from '../db/schema';
import { type CreateStockAssignmentInput } from '../schema';
import { createStockAssignment } from '../handlers/create_stock_assignment';
import { eq } from 'drizzle-orm';

describe('createStockAssignment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let riderId: number;
  let productId1: number;
  let productId2: number;

  beforeEach(async () => {
    // Create test rider
    const riderResult = await db.insert(usersTable)
      .values({
        username: 'test_rider',
        password_hash: 'hashed_password',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '1234567890',
        is_active: true
      })
      .returning()
      .execute();
    riderId = riderResult[0].id;

    // Create test products
    const product1Result = await db.insert(productsTable)
      .values({
        name: 'Product 1',
        description: 'Test product 1',
        price: '10.00',
        category: 'test',
        is_active: true
      })
      .returning()
      .execute();
    productId1 = product1Result[0].id;

    const product2Result = await db.insert(productsTable)
      .values({
        name: 'Product 2',
        description: 'Test product 2',
        price: '15.00',
        category: 'test',
        is_active: true
      })
      .returning()
      .execute();
    productId2 = product2Result[0].id;

    // Create inventory records
    await db.insert(inventoryTable)
      .values([
        {
          product_id: productId1,
          central_stock: 100,
          total_assigned: 0,
          total_sold: 0
        },
        {
          product_id: productId2,
          central_stock: 50,
          total_assigned: 10,
          total_sold: 0
        }
      ])
      .execute();
  });

  it('should create stock assignments for multiple products', async () => {
    const input: CreateStockAssignmentInput = {
      rider_id: riderId,
      assignments: [
        { product_id: productId1, quantity: 20 },
        { product_id: productId2, quantity: 15 }
      ]
    };

    const result = await createStockAssignment(input);

    expect(result).toHaveLength(2);
    
    // Check first assignment
    expect(result[0].rider_id).toEqual(riderId);
    expect(result[0].product_id).toEqual(productId1);
    expect(result[0].assigned_quantity).toEqual(20);
    expect(result[0].remaining_quantity).toEqual(20);
    expect(result[0].status).toEqual('assigned');
    expect(result[0].assignment_date).toBeInstanceOf(Date);
    expect(result[0].id).toBeDefined();

    // Check second assignment
    expect(result[1].rider_id).toEqual(riderId);
    expect(result[1].product_id).toEqual(productId2);
    expect(result[1].assigned_quantity).toEqual(15);
    expect(result[1].remaining_quantity).toEqual(15);
    expect(result[1].status).toEqual('assigned');
  });

  it('should update inventory total_assigned quantities', async () => {
    const input: CreateStockAssignmentInput = {
      rider_id: riderId,
      assignments: [
        { product_id: productId1, quantity: 30 },
        { product_id: productId2, quantity: 10 }
      ]
    };

    await createStockAssignment(input);

    // Check updated inventory
    const inventory1 = await db.select()
      .from(inventoryTable)
      .where(eq(inventoryTable.product_id, productId1))
      .execute();
    expect(inventory1[0].total_assigned).toEqual(30);

    const inventory2 = await db.select()
      .from(inventoryTable)
      .where(eq(inventoryTable.product_id, productId2))
      .execute();
    expect(inventory2[0].total_assigned).toEqual(20); // Was 10, added 10 more
  });

  it('should save assignments to database', async () => {
    const input: CreateStockAssignmentInput = {
      rider_id: riderId,
      assignments: [
        { product_id: productId1, quantity: 25 }
      ]
    };

    const result = await createStockAssignment(input);

    const assignments = await db.select()
      .from(stockAssignmentsTable)
      .where(eq(stockAssignmentsTable.id, result[0].id))
      .execute();

    expect(assignments).toHaveLength(1);
    expect(assignments[0].rider_id).toEqual(riderId);
    expect(assignments[0].product_id).toEqual(productId1);
    expect(assignments[0].assigned_quantity).toEqual(25);
    expect(assignments[0].remaining_quantity).toEqual(25);
    expect(assignments[0].status).toEqual('assigned');
  });

  it('should throw error for non-existent rider', async () => {
    const input: CreateStockAssignmentInput = {
      rider_id: 99999,
      assignments: [
        { product_id: productId1, quantity: 10 }
      ]
    };

    expect(createStockAssignment(input)).rejects.toThrow(/rider not found/i);
  });

  it('should throw error for inactive rider', async () => {
    // Create inactive rider
    const inactiveRiderResult = await db.insert(usersTable)
      .values({
        username: 'inactive_rider',
        password_hash: 'hashed_password',
        full_name: 'Inactive Rider',
        role: 'mobile_rider',
        phone: '9876543210',
        is_active: false
      })
      .returning()
      .execute();

    const input: CreateStockAssignmentInput = {
      rider_id: inactiveRiderResult[0].id,
      assignments: [
        { product_id: productId1, quantity: 10 }
      ]
    };

    expect(createStockAssignment(input)).rejects.toThrow(/rider not found/i);
  });

  it('should throw error for central manager role', async () => {
    // Create central manager
    const managerResult = await db.insert(usersTable)
      .values({
        username: 'test_manager',
        password_hash: 'hashed_password',
        full_name: 'Test Manager',
        role: 'central_manager',
        phone: '5555555555',
        is_active: true
      })
      .returning()
      .execute();

    const input: CreateStockAssignmentInput = {
      rider_id: managerResult[0].id,
      assignments: [
        { product_id: productId1, quantity: 10 }
      ]
    };

    expect(createStockAssignment(input)).rejects.toThrow(/rider not found/i);
  });

  it('should throw error for non-existent product', async () => {
    const input: CreateStockAssignmentInput = {
      rider_id: riderId,
      assignments: [
        { product_id: 99999, quantity: 10 }
      ]
    };

    expect(createStockAssignment(input)).rejects.toThrow(/product.*not found/i);
  });

  it('should throw error for inactive product', async () => {
    // Create inactive product
    const inactiveProductResult = await db.insert(productsTable)
      .values({
        name: 'Inactive Product',
        description: 'Test inactive product',
        price: '20.00',
        category: 'test',
        is_active: false
      })
      .returning()
      .execute();

    const input: CreateStockAssignmentInput = {
      rider_id: riderId,
      assignments: [
        { product_id: inactiveProductResult[0].id, quantity: 10 }
      ]
    };

    expect(createStockAssignment(input)).rejects.toThrow(/product.*not found/i);
  });

  it('should throw error for insufficient stock', async () => {
    const input: CreateStockAssignmentInput = {
      rider_id: riderId,
      assignments: [
        { product_id: productId1, quantity: 150 } // Only 100 available
      ]
    };

    expect(createStockAssignment(input)).rejects.toThrow(/insufficient stock/i);
  });

  it('should throw error when no inventory record exists', async () => {
    // Create product without inventory
    const productResult = await db.insert(productsTable)
      .values({
        name: 'No Inventory Product',
        description: 'Product without inventory',
        price: '5.00',
        category: 'test',
        is_active: true
      })
      .returning()
      .execute();

    const input: CreateStockAssignmentInput = {
      rider_id: riderId,
      assignments: [
        { product_id: productResult[0].id, quantity: 10 }
      ]
    };

    expect(createStockAssignment(input)).rejects.toThrow(/no inventory record/i);
  });

  it('should account for already assigned stock when checking availability', async () => {
    // Product 2 has 50 central stock but 10 already assigned, so only 40 available
    const input: CreateStockAssignmentInput = {
      rider_id: riderId,
      assignments: [
        { product_id: productId2, quantity: 45 } // More than 40 available
      ]
    };

    expect(createStockAssignment(input)).rejects.toThrow(/insufficient stock/i);
  });
});
