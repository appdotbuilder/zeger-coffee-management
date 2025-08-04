
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { dailyReconciliationsTable, usersTable } from '../db/schema';
import { getReconciliations } from '../handlers/get_reconciliations';

describe('getReconciliations', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all reconciliations when no rider filter provided', async () => {
    // Create test users
    const [rider1, rider2] = await db.insert(usersTable)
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

    // Create test reconciliations - insert them one at a time to ensure different created_at times
    const reconciliationDate = new Date('2023-12-01');
    
    // Insert first reconciliation
    await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider1.id,
        reconciliation_date: reconciliationDate,
        total_sales_amount: '150.75',
        total_transactions: 10,
        stock_photo_url: 'https://example.com/stock1.jpg',
        cash_photo_url: 'https://example.com/cash1.jpg',
        status: 'pending'
      })
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    // Insert second reconciliation
    await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider2.id,
        reconciliation_date: reconciliationDate,
        total_sales_amount: '200.50', 
        total_transactions: 15,
        stock_photo_url: 'https://example.com/stock2.jpg',
        cash_photo_url: 'https://example.com/cash2.jpg',
        status: 'approved'
      })
      .execute();

    const results = await getReconciliations();

    expect(results).toHaveLength(2);
    // Results should be ordered by created_at desc, so most recent (200.50) should be first
    expect(results[0].total_sales_amount).toEqual(200.50);
    expect(typeof results[0].total_sales_amount).toBe('number');
    expect(results[0].status).toEqual('approved');
    expect(results[1].total_sales_amount).toEqual(150.75);
    expect(results[1].status).toEqual('pending');
  });

  it('should filter reconciliations by rider when riderId provided', async () => {
    // Create test users
    const [rider1, rider2] = await db.insert(usersTable)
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

    // Create reconciliations for both riders
    const reconciliationDate = new Date('2023-12-01');
    await db.insert(dailyReconciliationsTable)
      .values([
        {
          rider_id: rider1.id,
          reconciliation_date: reconciliationDate,
          total_sales_amount: '150.75',
          total_transactions: 10,
          stock_photo_url: 'https://example.com/stock1.jpg',
          cash_photo_url: 'https://example.com/cash1.jpg',
          status: 'pending'
        },
        {
          rider_id: rider2.id,
          reconciliation_date: reconciliationDate,
          total_sales_amount: '200.50',
          total_transactions: 15,
          stock_photo_url: 'https://example.com/stock2.jpg',
          cash_photo_url: 'https://example.com/cash2.jpg',
          status: 'approved'
        }
      ])
      .execute();

    const results = await getReconciliations(rider1.id);

    expect(results).toHaveLength(1);
    expect(results[0].rider_id).toEqual(rider1.id);
    expect(results[0].total_sales_amount).toEqual(150.75);
    expect(results[0].status).toEqual('pending');
  });

  it('should return empty array when no reconciliations exist', async () => {
    const results = await getReconciliations();
    expect(results).toHaveLength(0);
  });

  it('should return empty array when filtering by non-existent rider', async () => {
    const results = await getReconciliations(999);
    expect(results).toHaveLength(0);
  });

  it('should order reconciliations by creation date descending', async () => {
    // Create test user
    const [rider] = await db.insert(usersTable)
      .values([{
        username: 'rider1',
        password_hash: 'hash1',
        full_name: 'Rider One',
        role: 'mobile_rider'
      }])
      .returning()
      .execute();

    const reconciliationDate = new Date('2023-12-01');
    
    // Insert first reconciliation
    await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider.id,
        reconciliation_date: reconciliationDate,
        total_sales_amount: '100.00',
        total_transactions: 5,
        stock_photo_url: 'https://example.com/stock1.jpg',
        cash_photo_url: 'https://example.com/cash1.jpg',
        status: 'approved'
      })
      .execute();

    // Ensure different timestamp
    await new Promise(resolve => setTimeout(resolve, 10));
    
    // Insert second reconciliation (should be more recent)
    await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider.id,
        reconciliation_date: reconciliationDate,
        total_sales_amount: '200.00',
        total_transactions: 10,
        stock_photo_url: 'https://example.com/stock2.jpg',
        cash_photo_url: 'https://example.com/cash2.jpg', 
        status: 'pending'
      })
      .execute();

    const results = await getReconciliations();

    expect(results).toHaveLength(2);
    // Most recent (200.00) should be first due to created_at desc ordering
    expect(results[0].total_sales_amount).toEqual(200.00);
    expect(results[1].total_sales_amount).toEqual(100.00);
    expect(results[0].created_at > results[1].created_at).toBe(true);
  });
});
