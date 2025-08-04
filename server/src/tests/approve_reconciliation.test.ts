
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, dailyReconciliationsTable, productsTable, stockAssignmentsTable } from '../db/schema';
import { type ApproveReconciliationInput } from '../schema';
import { approveReconciliation } from '../handlers/approve_reconciliation';
import { eq, and } from 'drizzle-orm';

describe('approveReconciliation', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should approve a pending reconciliation', async () => {
    // Create manager user
    const manager = await db.insert(usersTable)
      .values({
        username: 'manager1',
        password_hash: 'hashedpassword',
        full_name: 'Test Manager',
        role: 'central_manager',
        phone: '1234567890'
      })
      .returning()
      .execute();

    // Create rider user
    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '0987654321'
      })
      .returning()
      .execute();

    // Create reconciliation
    const reconciliation = await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider[0].id,
        reconciliation_date: new Date(),
        total_sales_amount: '150.00',
        total_transactions: 5,
        stock_photo_url: 'https://example.com/stock.jpg',
        cash_photo_url: 'https://example.com/cash.jpg',
        notes: 'Initial notes',
        status: 'pending'
      })
      .returning()
      .execute();

    const input: ApproveReconciliationInput = {
      reconciliation_id: reconciliation[0].id,
      approved: true,
      notes: 'Approved by manager'
    };

    const result = await approveReconciliation(manager[0].id, input);

    expect(result.id).toEqual(reconciliation[0].id);
    expect(result.status).toEqual('approved');
    expect(result.approved_by).toEqual(manager[0].id);
    expect(result.approved_at).toBeInstanceOf(Date);
    expect(result.notes).toEqual('Approved by manager');
    expect(result.total_sales_amount).toEqual(150.00);
    expect(typeof result.total_sales_amount).toBe('number');
  });

  it('should reject a pending reconciliation', async () => {
    // Create manager user
    const manager = await db.insert(usersTable)
      .values({
        username: 'manager1',
        password_hash: 'hashedpassword',
        full_name: 'Test Manager',
        role: 'central_manager',
        phone: '1234567890'
      })
      .returning()
      .execute();

    // Create rider user
    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '0987654321'
      })
      .returning()
      .execute();

    // Create reconciliation
    const reconciliation = await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider[0].id,
        reconciliation_date: new Date(),
        total_sales_amount: '100.00',
        total_transactions: 3,
        stock_photo_url: 'https://example.com/stock.jpg',
        cash_photo_url: 'https://example.com/cash.jpg',
        status: 'pending'
      })
      .returning()
      .execute();

    const input: ApproveReconciliationInput = {
      reconciliation_id: reconciliation[0].id,
      approved: false,
      notes: 'Issues with documentation'
    };

    const result = await approveReconciliation(manager[0].id, input);

    expect(result.status).toEqual('rejected');
    expect(result.approved_by).toEqual(manager[0].id);
    expect(result.notes).toEqual('Issues with documentation');
  });

  it('should update stock assignments to reconciled when approved', async () => {
    // Create manager and rider users
    const manager = await db.insert(usersTable)
      .values({
        username: 'manager1',
        password_hash: 'hashedpassword',
        full_name: 'Test Manager',
        role: 'central_manager',
        phone: '1234567890'
      })
      .returning()
      .execute();

    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '0987654321'
      })
      .returning()
      .execute();

    // Create product
    const product = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        price: '10.00',
        category: 'test'
      })
      .returning()
      .execute();

    // Create stock assignment
    await db.insert(stockAssignmentsTable)
      .values({
        rider_id: rider[0].id,
        product_id: product[0].id,
        assigned_quantity: 10,
        remaining_quantity: 5,
        status: 'assigned',
        assignment_date: new Date()
      })
      .execute();

    // Create reconciliation
    const reconciliation = await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider[0].id,
        reconciliation_date: new Date(),
        total_sales_amount: '50.00',
        total_transactions: 2,
        stock_photo_url: 'https://example.com/stock.jpg',
        cash_photo_url: 'https://example.com/cash.jpg',
        status: 'pending'
      })
      .returning()
      .execute();

    const input: ApproveReconciliationInput = {
      reconciliation_id: reconciliation[0].id,
      approved: true
    };

    await approveReconciliation(manager[0].id, input);

    // Check that stock assignments were updated to reconciled
    const stockAssignments = await db.select()
      .from(stockAssignmentsTable)
      .where(and(
        eq(stockAssignmentsTable.rider_id, rider[0].id),
        eq(stockAssignmentsTable.status, 'reconciled')
      ))
      .execute();

    expect(stockAssignments.length).toBeGreaterThan(0);
    expect(stockAssignments[0].status).toEqual('reconciled');
  });

  it('should throw error for non-existent reconciliation', async () => {
    const input: ApproveReconciliationInput = {
      reconciliation_id: 999,
      approved: true
    };

    await expect(approveReconciliation(1, input)).rejects.toThrow(/not found/i);
  });

  it('should throw error for non-pending reconciliation', async () => {
    // Create manager and rider users
    const manager = await db.insert(usersTable)
      .values({
        username: 'manager1',
        password_hash: 'hashedpassword',
        full_name: 'Test Manager',
        role: 'central_manager',
        phone: '1234567890'
      })
      .returning()
      .execute();

    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '0987654321'
      })
      .returning()
      .execute();

    // Create already approved reconciliation
    const reconciliation = await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider[0].id,
        reconciliation_date: new Date(),
        total_sales_amount: '100.00',
        total_transactions: 3,
        stock_photo_url: 'https://example.com/stock.jpg',
        cash_photo_url: 'https://example.com/cash.jpg',
        status: 'approved',
        approved_by: manager[0].id,
        approved_at: new Date()
      })
      .returning()
      .execute();

    const input: ApproveReconciliationInput = {
      reconciliation_id: reconciliation[0].id,
      approved: true
    };

    await expect(approveReconciliation(manager[0].id, input)).rejects.toThrow(/not pending/i);
  });

  it('should preserve existing notes when none provided', async () => {
    // Create manager and rider users
    const manager = await db.insert(usersTable)
      .values({
        username: 'manager1',
        password_hash: 'hashedpassword',
        full_name: 'Test Manager',
        role: 'central_manager',
        phone: '1234567890'
      })
      .returning()
      .execute();

    const rider = await db.insert(usersTable)
      .values({
        username: 'rider1',
        password_hash: 'hashedpassword',
        full_name: 'Test Rider',
        role: 'mobile_rider',
        phone: '0987654321'
      })
      .returning()
      .execute();

    // Create reconciliation with existing notes
    const reconciliation = await db.insert(dailyReconciliationsTable)
      .values({
        rider_id: rider[0].id,
        reconciliation_date: new Date(),
        total_sales_amount: '75.00',
        total_transactions: 2,
        stock_photo_url: 'https://example.com/stock.jpg',
        cash_photo_url: 'https://example.com/cash.jpg',
        notes: 'Original rider notes',
        status: 'pending'
      })
      .returning()
      .execute();

    const input: ApproveReconciliationInput = {
      reconciliation_id: reconciliation[0].id,
      approved: true
    };

    const result = await approveReconciliation(manager[0].id, input);

    expect(result.notes).toEqual('Original rider notes');
  });
});
