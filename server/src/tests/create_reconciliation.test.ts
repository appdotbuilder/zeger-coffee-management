
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, transactionsTable, dailyReconciliationsTable, customersTable, productsTable } from '../db/schema';
import { type CreateReconciliationInput } from '../schema';
import { createReconciliation } from '../handlers/create_reconciliation';
import { eq } from 'drizzle-orm';

// Test input
const testInput: CreateReconciliationInput = {
  stock_photo_url: 'https://example.com/stock-photo.jpg',
  cash_photo_url: 'https://example.com/cash-photo.jpg',
  notes: 'End of day reconciliation'
};

describe('createReconciliation', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let riderId: number;
  let managerId: number;
  let customerId: number;
  let productId: number;

  beforeEach(async () => {
    // Create test rider
    const riderResult = await db.insert(usersTable)
      .values({
        username: 'test_rider',
        password_hash: 'hashed_password',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '1234567890'
      })
      .returning()
      .execute();
    riderId = riderResult[0].id;

    // Create test manager
    const managerResult = await db.insert(usersTable)
      .values({
        username: 'test_manager',
        password_hash: 'hashed_password',
        full_name: 'Test Manager',
        role: 'central_manager',
        phone: '0987654321'
      })
      .returning()
      .execute();
    managerId = managerResult[0].id;

    // Create test customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '5555555555',
        email: 'test@example.com'
      })
      .returning()
      .execute();
    customerId = customerResult[0].id;

    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        description: 'A test product',
        price: '19.99',
        category: 'Test Category'
      })
      .returning()
      .execute();
    productId = productResult[0].id;
  });

  it('should create a reconciliation for a rider', async () => {
    const result = await createReconciliation(riderId, testInput);

    // Basic field validation
    expect(result.rider_id).toEqual(riderId);
    expect(result.stock_photo_url).toEqual(testInput.stock_photo_url);
    expect(result.cash_photo_url).toEqual(testInput.cash_photo_url);
    expect(result.notes).toEqual(testInput.notes ?? null);
    expect(result.status).toEqual('pending');
    expect(result.approved_by).toBeNull();
    expect(result.approved_at).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.reconciliation_date).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    
    // Verify numeric fields
    expect(typeof result.total_sales_amount).toBe('number');
    expect(typeof result.total_transactions).toBe('number');
  });

  it('should calculate sales data correctly with no transactions', async () => {
    const result = await createReconciliation(riderId, testInput);

    expect(result.total_sales_amount).toEqual(0);
    expect(result.total_transactions).toEqual(0);
  });

  it('should calculate sales data correctly with transactions', async () => {
    // Create test transactions for today
    await db.insert(transactionsTable)
      .values([
        {
          customer_id: customerId,
          seller_id: riderId,
          total_amount: '50.00',
          transaction_type: 'sale',
          loyalty_points_earned: 5,
          loyalty_points_used: 0
        },
        {
          customer_id: customerId,
          seller_id: riderId,
          total_amount: '25.50',
          transaction_type: 'sale',
          loyalty_points_earned: 2,
          loyalty_points_used: 0
        }
      ])
      .execute();

    const result = await createReconciliation(riderId, testInput);

    expect(result.total_sales_amount).toEqual(75.50);
    expect(result.total_transactions).toEqual(2);
  });

  it('should save reconciliation to database', async () => {
    const result = await createReconciliation(riderId, testInput);

    const reconciliations = await db.select()
      .from(dailyReconciliationsTable)
      .where(eq(dailyReconciliationsTable.id, result.id))
      .execute();

    expect(reconciliations).toHaveLength(1);
    expect(reconciliations[0].rider_id).toEqual(riderId);
    expect(reconciliations[0].stock_photo_url).toEqual(testInput.stock_photo_url);
    expect(reconciliations[0].cash_photo_url).toEqual(testInput.cash_photo_url);
    expect(reconciliations[0].notes).toEqual(testInput.notes ?? null);
    expect(reconciliations[0].status).toEqual('pending');
    expect(parseFloat(reconciliations[0].total_sales_amount)).toEqual(0);
    expect(reconciliations[0].total_transactions).toEqual(0);
  });

  it('should only include transactions from today', async () => {
    // Create transaction from yesterday
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    await db.insert(transactionsTable)
      .values({
        customer_id: customerId,
        seller_id: riderId,
        total_amount: '100.00',
        transaction_type: 'sale',
        loyalty_points_earned: 10,
        loyalty_points_used: 0,
        created_at: yesterday
      })
      .execute();

    // Create transaction for today
    await db.insert(transactionsTable)
      .values({
        customer_id: customerId,
        seller_id: riderId,
        total_amount: '30.00',
        transaction_type: 'sale',
        loyalty_points_earned: 3,
        loyalty_points_used: 0
      })
      .execute();

    const result = await createReconciliation(riderId, testInput);

    // Should only include today's transaction
    expect(result.total_sales_amount).toEqual(30.00);
    expect(result.total_transactions).toEqual(1);
  });

  it('should only include transactions for the specific rider', async () => {
    // Create transaction for different rider
    await db.insert(transactionsTable)
      .values({
        customer_id: customerId,
        seller_id: managerId,
        total_amount: '100.00',
        transaction_type: 'sale',
        loyalty_points_earned: 10,
        loyalty_points_used: 0
      })
      .execute();

    // Create transaction for our rider
    await db.insert(transactionsTable)
      .values({
        customer_id: customerId,
        seller_id: riderId,
        total_amount: '40.00',
        transaction_type: 'sale',
        loyalty_points_earned: 4,
        loyalty_points_used: 0
      })
      .execute();

    const result = await createReconciliation(riderId, testInput);

    // Should only include our rider's transaction
    expect(result.total_sales_amount).toEqual(40.00);
    expect(result.total_transactions).toEqual(1);
  });

  it('should handle optional notes correctly', async () => {
    const inputWithoutNotes: CreateReconciliationInput = {
      stock_photo_url: 'https://example.com/stock-photo.jpg',
      cash_photo_url: 'https://example.com/cash-photo.jpg'
    };

    const result = await createReconciliation(riderId, inputWithoutNotes);

    expect(result.notes).toBeNull();
  });

  it('should throw error for non-existent rider', async () => {
    const nonExistentRiderId = 99999;

    await expect(() => createReconciliation(nonExistentRiderId, testInput))
      .toThrow(/rider not found/i);
  });

  it('should throw error for non-mobile rider role', async () => {
    await expect(() => createReconciliation(managerId, testInput))
      .toThrow(/only mobile riders can create reconciliations/i);
  });
});
