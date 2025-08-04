
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, customersTable, transactionsTable } from '../db/schema';
import { getTransactions } from '../handlers/get_transactions';

describe('getTransactions', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no transactions exist', async () => {
    const result = await getTransactions();
    expect(result).toEqual([]);
  });

  it('should fetch all transactions without seller filter', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          username: 'manager1',
          password_hash: 'hash1',
          full_name: 'Manager One',
          role: 'central_manager'
        },
        {
          username: 'rider1',
          password_hash: 'hash2',
          full_name: 'Rider One',
          role: 'mobile_rider'
        }
      ])
      .returning()
      .execute();

    // Create test customer
    const customers = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '1234567890'
      })
      .returning()
      .execute();

    // Create test transactions separately to ensure different timestamps
    await db.insert(transactionsTable)
      .values({
        customer_id: customers[0].id,
        seller_id: users[0].id,
        total_amount: '150.75',
        transaction_type: 'sale',
        loyalty_points_earned: 15,
        loyalty_points_used: 5
      })
      .execute();

    await db.insert(transactionsTable)
      .values({
        customer_id: null,
        seller_id: users[1].id,
        total_amount: '89.50',
        transaction_type: 'sale',
        loyalty_points_earned: 8,
        loyalty_points_used: 0
      })
      .execute();

    const result = await getTransactions();

    expect(result).toHaveLength(2);
    // Check that numeric conversion works
    expect(typeof result[0].total_amount).toBe('number');
    expect(typeof result[1].total_amount).toBe('number');
    // Check that all expected amounts are present
    const amounts = result.map(t => t.total_amount).sort((a, b) => a - b);
    expect(amounts).toEqual([89.50, 150.75]);
  });

  it('should filter transactions by seller_id', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          username: 'rider1',
          password_hash: 'hash1',
          full_name: 'Rider One',
          role: 'mobile_rider'
        },
        {
          username: 'rider2',
          password_hash: 'hash2',
          full_name: 'Rider Two',
          role: 'mobile_rider'
        }
      ])
      .returning()
      .execute();

    // Create test transactions for different sellers
    await db.insert(transactionsTable)
      .values({
        customer_id: null,
        seller_id: users[0].id,
        total_amount: '100.00',
        transaction_type: 'sale',
        loyalty_points_earned: 10,
        loyalty_points_used: 0
      })
      .execute();

    await db.insert(transactionsTable)
      .values({
        customer_id: null,
        seller_id: users[1].id,
        total_amount: '200.00',
        transaction_type: 'sale',
        loyalty_points_earned: 20,
        loyalty_points_used: 0
      })
      .execute();

    await db.insert(transactionsTable)
      .values({
        customer_id: null,
        seller_id: users[0].id,
        total_amount: '50.00',
        transaction_type: 'refund',
        loyalty_points_earned: 0,
        loyalty_points_used: 0
      })
      .execute();

    const result = await getTransactions(users[0].id);

    expect(result).toHaveLength(2);
    expect(result.every(t => t.seller_id === users[0].id)).toBe(true);
    // Check that the correct amounts are present for this seller
    const amounts = result.map(t => t.total_amount).sort((a, b) => a - b);
    expect(amounts).toEqual([50.00, 100.00]);
  });

  it('should return transactions ordered by creation date descending', async () => {
    // Create test user
    const users = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hash1',
        full_name: 'Rider One',
        role: 'mobile_rider'
      })
      .returning()
      .execute();

    // Create transactions with explicit timestamps
    const now = new Date();
    const earlier = new Date(now.getTime() - 60000); // 1 minute earlier

    await db.insert(transactionsTable)
      .values([
        {
          customer_id: null,
          seller_id: users[0].id,
          total_amount: '100.00',
          transaction_type: 'sale',
          loyalty_points_earned: 10,
          loyalty_points_used: 0,
          created_at: earlier
        },
        {
          customer_id: null,
          seller_id: users[0].id,
          total_amount: '200.00',
          transaction_type: 'sale',
          loyalty_points_earned: 20,
          loyalty_points_used: 0,
          created_at: now
        }
      ])
      .execute();

    const result = await getTransactions();

    expect(result).toHaveLength(2);
    expect(result[0].total_amount).toEqual(200.00); // Newer transaction first
    expect(result[1].total_amount).toEqual(100.00); // Older transaction second
    expect(result[0].created_at >= result[1].created_at).toBe(true);
  });

  it('should return empty array when filtering by non-existent seller', async () => {
    // Create test user and transaction
    const users = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hash1',
        full_name: 'Rider One',
        role: 'mobile_rider'
      })
      .returning()
      .execute();

    await db.insert(transactionsTable)
      .values({
        customer_id: null,
        seller_id: users[0].id,
        total_amount: '100.00',
        transaction_type: 'sale',
        loyalty_points_earned: 10,
        loyalty_points_used: 0
      })
      .execute();

    const result = await getTransactions(99999); // Non-existent seller ID

    expect(result).toEqual([]);
  });

  it('should handle transactions with null customer_id', async () => {
    // Create test user
    const users = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hash1',
        full_name: 'Rider One',
        role: 'mobile_rider'
      })
      .returning()
      .execute();

    // Create transaction without customer
    await db.insert(transactionsTable)
      .values({
        customer_id: null,
        seller_id: users[0].id,
        total_amount: '75.25',
        transaction_type: 'sale',
        loyalty_points_earned: 7,
        loyalty_points_used: 0
      })
      .execute();

    const result = await getTransactions();

    expect(result).toHaveLength(1);
    expect(result[0].customer_id).toBeNull();
    expect(result[0].total_amount).toEqual(75.25);
    expect(typeof result[0].total_amount).toBe('number');
  });
});
