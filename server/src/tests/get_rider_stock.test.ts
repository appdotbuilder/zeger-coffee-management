
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable, stockAssignmentsTable } from '../db/schema';
import { getRiderStock } from '../handlers/get_rider_stock';
import { eq } from 'drizzle-orm';

describe('getRiderStock', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when rider has no stock assignments', async () => {
    // Create a rider user
    const riderResults = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '1234567890'
      })
      .returning()
      .execute();

    const riderId = riderResults[0].id;
    const result = await getRiderStock(riderId);

    expect(result).toEqual([]);
  });

  it('should return stock assignments for a specific rider', async () => {
    // Create a rider user
    const riderResults = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '1234567890'
      })
      .returning()
      .execute();

    const riderId = riderResults[0].id;

    // Create a product
    const productResults = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        description: 'A test product',
        price: '19.99',
        category: 'Electronics'
      })
      .returning()
      .execute();

    const productId = productResults[0].id;

    // Create stock assignment
    const assignmentDate = new Date();
    await db.insert(stockAssignmentsTable)
      .values({
        rider_id: riderId,
        product_id: productId,
        assigned_quantity: 50,
        remaining_quantity: 30,
        status: 'assigned',
        assignment_date: assignmentDate
      })
      .execute();

    const result = await getRiderStock(riderId);

    expect(result).toHaveLength(1);
    expect(result[0].rider_id).toEqual(riderId);
    expect(result[0].product_id).toEqual(productId);
    expect(result[0].assigned_quantity).toEqual(50);
    expect(result[0].remaining_quantity).toEqual(30);
    expect(result[0].status).toEqual('assigned');
    expect(result[0].assignment_date).toBeInstanceOf(Date);
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return multiple stock assignments for a rider', async () => {
    // Create a rider user
    const riderResults = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '1234567890'
      })
      .returning()
      .execute();

    const riderId = riderResults[0].id;

    // Create two products
    const product1Results = await db.insert(productsTable)
      .values({
        name: 'Product 1',
        description: 'First product',
        price: '10.00',
        category: 'Category A'
      })
      .returning()
      .execute();

    const product2Results = await db.insert(productsTable)
      .values({
        name: 'Product 2',
        description: 'Second product',
        price: '20.00',
        category: 'Category B'
      })
      .returning()
      .execute();

    const product1Id = product1Results[0].id;
    const product2Id = product2Results[0].id;

    // Create multiple stock assignments
    const assignmentDate = new Date();
    await db.insert(stockAssignmentsTable)
      .values([
        {
          rider_id: riderId,
          product_id: product1Id,
          assigned_quantity: 30,
          remaining_quantity: 25,
          status: 'assigned',
          assignment_date: assignmentDate
        },
        {
          rider_id: riderId,
          product_id: product2Id,
          assigned_quantity: 20,
          remaining_quantity: 15,
          status: 'pending',
          assignment_date: assignmentDate
        }
      ])
      .execute();

    const result = await getRiderStock(riderId);

    expect(result).toHaveLength(2);
    
    // Check first assignment
    const assignment1 = result.find(a => a.product_id === product1Id);
    expect(assignment1).toBeDefined();
    expect(assignment1!.assigned_quantity).toEqual(30);
    expect(assignment1!.remaining_quantity).toEqual(25);
    expect(assignment1!.status).toEqual('assigned');

    // Check second assignment
    const assignment2 = result.find(a => a.product_id === product2Id);
    expect(assignment2).toBeDefined();
    expect(assignment2!.assigned_quantity).toEqual(20);
    expect(assignment2!.remaining_quantity).toEqual(15);
    expect(assignment2!.status).toEqual('pending');
  });

  it('should not return stock assignments for other riders', async () => {
    // Create two rider users
    const rider1Results = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider 1',
        role: 'mobile_rider',
        phone: '1234567890'
      })
      .returning()
      .execute();

    const rider2Results = await db.insert(usersTable)
      .values({
        username: 'rider2',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider 2',
        role: 'mobile_rider',
        phone: '0987654321'
      })
      .returning()
      .execute();

    const rider1Id = rider1Results[0].id;
    const rider2Id = rider2Results[0].id;

    // Create a product
    const productResults = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        description: 'A test product',
        price: '15.00',
        category: 'Test Category'
      })
      .returning()
      .execute();

    const productId = productResults[0].id;

    // Create stock assignments for both riders
    const assignmentDate = new Date();
    await db.insert(stockAssignmentsTable)
      .values([
        {
          rider_id: rider1Id,
          product_id: productId,
          assigned_quantity: 25,
          remaining_quantity: 20,
          status: 'assigned',
          assignment_date: assignmentDate
        },
        {
          rider_id: rider2Id,
          product_id: productId,
          assigned_quantity: 35,
          remaining_quantity: 30,
          status: 'assigned',
          assignment_date: assignmentDate
        }
      ])
      .execute();

    // Get stock for rider1 only
    const result = await getRiderStock(rider1Id);

    expect(result).toHaveLength(1);
    expect(result[0].rider_id).toEqual(rider1Id);
    expect(result[0].assigned_quantity).toEqual(25);
    expect(result[0].remaining_quantity).toEqual(20);
  });
});
