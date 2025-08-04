
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable, stockAssignmentsTable, transactionsTable, dailyReconciliationsTable } from '../db/schema';
import { getRiderPerformance } from '../handlers/get_rider_performance';

describe('getRiderPerformance', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no riders exist', async () => {
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-07');

    const result = await getRiderPerformance(startDate, endDate);

    expect(result).toEqual([]);
  });

  it('should return performance data for single rider', async () => {
    // Create test rider
    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hash123',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '1234567890',
        is_active: true
      })
      .returning()
      .execute();

    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        description: 'Product for testing',
        price: '10.00',
        category: 'test'
      })
      .returning()
      .execute();

    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-07');
    const assignmentDate = new Date('2024-01-02');
    const transactionDate = new Date('2024-01-03');
    const reconciliationDate = new Date('2024-01-04');

    // Create stock assignment
    await db.insert(stockAssignmentsTable)
      .values({
        rider_id: rider[0].id,
        product_id: product[0].id,
        assigned_quantity: 10,
        remaining_quantity: 5,
        status: 'assigned',
        assignment_date: assignmentDate
      })
      .execute();

    // Create transaction
    await db.insert(transactionsTable)
      .values({
        seller_id: rider[0].id,
        total_amount: '50.00',
        transaction_type: 'sale',
        loyalty_points_earned: 5,
        loyalty_points_used: 0,
        created_at: transactionDate
      })
      .execute();

    // Create reconciliation
    await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider[0].id,
        reconciliation_date: reconciliationDate,
        total_sales_amount: '50.00',
        total_transactions: 1,
        stock_photo_url: 'http://example.com/stock.jpg',
        cash_photo_url: 'http://example.com/cash.jpg',
        status: 'approved'
      })
      .execute();

    const result = await getRiderPerformance(startDate, endDate);

    expect(result).toHaveLength(1);
    const performance = result[0];
    expect(performance.rider_id).toEqual(rider[0].id);
    expect(performance.rider_name).toEqual('Test Rider');
    expect(performance.total_sales).toEqual(50.00);
    expect(performance.total_transactions).toEqual(1);
    expect(performance.assigned_stock_value).toEqual(100.00);
    expect(performance.reconciliation_rate).toEqual(1.0);
    expect(performance.period_start).toEqual(startDate);
    expect(performance.period_end).toEqual(endDate);
  });

  it('should filter by date range correctly', async () => {
    // Create test rider
    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hash123',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        is_active: true
      })
      .returning()
      .execute();

    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        price: '10.00',
        category: 'test'
      })
      .returning()
      .execute();

    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-07');

    // Create transaction outside date range
    await db.insert(transactionsTable)
      .values({
        seller_id: rider[0].id,
        total_amount: '25.00',
        transaction_type: 'sale',
        created_at: new Date('2023-12-31') // Before start date
      })
      .execute();

    // Create transaction within date range
    await db.insert(transactionsTable)
      .values({
        seller_id: rider[0].id,
        total_amount: '30.00',
        transaction_type: 'sale',
        created_at: new Date('2024-01-03')
      })
      .execute();

    const result = await getRiderPerformance(startDate, endDate);

    expect(result).toHaveLength(1);
    expect(result[0].total_sales).toEqual(30.00);
    expect(result[0].total_transactions).toEqual(1);
  });

  it('should exclude inactive riders', async () => {
    // Create active rider
    const activeRider = await db.insert(usersTable)
      .values({
        username: 'active_rider',
        password_hash: 'hash123',
        full_name: 'Active Rider',
        role: 'mobile_rider',
        is_active: true
      })
      .returning()
      .execute();

    // Create inactive rider
    await db.insert(usersTable)
      .values({
        username: 'inactive_rider',
        password_hash: 'hash123',
        full_name: 'Inactive Rider',
        role: 'mobile_rider',
        is_active: false
      })
      .execute();

    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-07');

    const result = await getRiderPerformance(startDate, endDate);

    expect(result).toHaveLength(1);
    expect(result[0].rider_id).toEqual(activeRider[0].id);
    expect(result[0].rider_name).toEqual('Active Rider');
  });

  it('should calculate reconciliation rate correctly', async () => {
    // Create test rider
    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hash123',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        is_active: true
      })
      .returning()
      .execute();

    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-07');

    // Create multiple reconciliations with different statuses
    await db.insert(dailyReconciliationsTable)
      .values([
        {
          rider_id: rider[0].id,
          reconciliation_date: new Date('2024-01-02'),
          total_sales_amount: '50.00',
          total_transactions: 1,
          stock_photo_url: 'http://example.com/stock1.jpg',
          cash_photo_url: 'http://example.com/cash1.jpg',
          status: 'approved'
        },
        {
          rider_id: rider[0].id,
          reconciliation_date: new Date('2024-01-03'),
          total_sales_amount: '30.00',
          total_transactions: 1,
          stock_photo_url: 'http://example.com/stock2.jpg',
          cash_photo_url: 'http://example.com/cash2.jpg',
          status: 'rejected'
        },
        {
          rider_id: rider[0].id,
          reconciliation_date: new Date('2024-01-04'),
          total_sales_amount: '40.00',
          total_transactions: 1,
          stock_photo_url: 'http://example.com/stock3.jpg',
          cash_photo_url: 'http://example.com/cash3.jpg',
          status: 'pending'
        }
      ])
      .execute();

    const result = await getRiderPerformance(startDate, endDate);

    expect(result).toHaveLength(1);
    expect(result[0].reconciliation_rate).toBeCloseTo(0.333, 2); // 1 approved out of 3 total
  });

  it('should handle zero values gracefully', async () => {
    // Create test rider with no activity
    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hash123',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        is_active: true
      })
      .returning()
      .execute();

    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-07');

    const result = await getRiderPerformance(startDate, endDate);

    expect(result).toHaveLength(1);
    expect(result[0].total_sales).toEqual(0);
    expect(result[0].total_transactions).toEqual(0);
    expect(result[0].assigned_stock_value).toEqual(0);
    expect(result[0].reconciliation_rate).toEqual(0);
  });
});
