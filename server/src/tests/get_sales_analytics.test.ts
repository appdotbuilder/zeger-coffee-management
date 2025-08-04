
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable, customersTable, transactionsTable, transactionItemsTable } from '../db/schema';
import { getSalesAnalytics } from '../handlers/get_sales_analytics';

describe('getSalesAnalytics', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty analytics for no transactions', async () => {
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');

    const result = await getSalesAnalytics(startDate, endDate);

    expect(result.total_sales).toBe(0);
    expect(result.total_transactions).toBe(0);
    expect(result.best_selling_product).toBeNull();
    expect(result.top_customer).toBeNull();
    expect(result.period_start).toEqual(startDate);
    expect(result.period_end).toEqual(endDate);
  });

  it('should calculate analytics correctly with transactions', async () => {
    // Create test data
    const seller = await db.insert(usersTable).values({
      username: 'seller1',
      password_hash: 'hash',
      full_name: 'Seller One',
      role: 'mobile_rider'
    }).returning().execute();

    const customer = await db.insert(customersTable).values({
      name: 'John Doe',
      phone: '1234567890',
      email: 'john@example.com'
    }).returning().execute();

    const products = await db.insert(productsTable).values([
      {
        name: 'Product A',
        description: 'Description A',
        price: '10.00',
        category: 'Category 1'
      },
      {
        name: 'Product B',
        description: 'Description B',
        price: '20.00',
        category: 'Category 2'
      }
    ]).returning().execute();

    // Create transactions within date range
    const transaction1 = await db.insert(transactionsTable).values({
      customer_id: customer[0].id,
      seller_id: seller[0].id,
      total_amount: '50.00',
      transaction_type: 'sale',
      created_at: new Date('2024-01-15')
    }).returning().execute();

    const transaction2 = await db.insert(transactionsTable).values({
      customer_id: customer[0].id,
      seller_id: seller[0].id,
      total_amount: '30.00',
      transaction_type: 'sale',
      created_at: new Date('2024-01-20')
    }).returning().execute();

    // Create transaction items
    await db.insert(transactionItemsTable).values([
      {
        transaction_id: transaction1[0].id,
        product_id: products[0].id,
        quantity: 3,
        unit_price: '10.00',
        subtotal: '30.00'
      },
      {
        transaction_id: transaction1[0].id,
        product_id: products[1].id,
        quantity: 1,
        unit_price: '20.00',
        subtotal: '20.00'
      },
      {
        transaction_id: transaction2[0].id,
        product_id: products[0].id,
        quantity: 1,
        unit_price: '10.00',
        subtotal: '10.00'
      }
    ]).execute();

    const result = await getSalesAnalytics(
      new Date('2024-01-01'),
      new Date('2024-01-31')
    );

    expect(result.total_sales).toBe(80);
    expect(result.total_transactions).toBe(2);
    expect(result.best_selling_product).toBe('Product A'); // 3 + 1 = 4 units
    expect(result.top_customer).toBe('John Doe');
  });

  it('should filter transactions by date range', async () => {
    // Create test data
    const seller = await db.insert(usersTable).values({
      username: 'seller1',
      password_hash: 'hash',
      full_name: 'Seller One',
      role: 'mobile_rider'
    }).returning().execute();

    const customer = await db.insert(customersTable).values({
      name: 'Jane Doe',
      phone: '9876543210',
      email: 'jane@example.com'
    }).returning().execute();

    const product = await db.insert(productsTable).values({
      name: 'Test Product',
      description: 'Test Description',
      price: '25.00',
      category: 'Test Category'
    }).returning().execute();

    // Transaction outside date range
    await db.insert(transactionsTable).values({
      customer_id: customer[0].id,
      seller_id: seller[0].id,
      total_amount: '100.00',
      transaction_type: 'sale',
      created_at: new Date('2023-12-31')
    }).execute();

    // Transaction inside date range
    const validTransaction = await db.insert(transactionsTable).values({
      customer_id: customer[0].id,
      seller_id: seller[0].id,
      total_amount: '25.00',
      transaction_type: 'sale',
      created_at: new Date('2024-01-15')
    }).returning().execute();

    await db.insert(transactionItemsTable).values({
      transaction_id: validTransaction[0].id,
      product_id: product[0].id,
      quantity: 1,
      unit_price: '25.00',
      subtotal: '25.00'
    }).execute();

    const result = await getSalesAnalytics(
      new Date('2024-01-01'),
      new Date('2024-01-31')
    );

    expect(result.total_sales).toBe(25);
    expect(result.total_transactions).toBe(1);
    expect(result.best_selling_product).toBe('Test Product');
    expect(result.top_customer).toBe('Jane Doe');
  });

  it('should exclude refund transactions', async () => {
    // Create test data
    const seller = await db.insert(usersTable).values({
      username: 'seller1',
      password_hash: 'hash',
      full_name: 'Seller One',
      role: 'mobile_rider'
    }).returning().execute();

    const customer = await db.insert(customersTable).values({
      name: 'Test Customer',
      phone: '5555555555',
      email: 'test@example.com'
    }).returning().execute();

    const product = await db.insert(productsTable).values({
      name: 'Refund Product',
      description: 'Product for refund test',
      price: '15.00',
      category: 'Test'
    }).returning().execute();

    // Sale transaction
    const saleTransaction = await db.insert(transactionsTable).values({
      customer_id: customer[0].id,
      seller_id: seller[0].id,
      total_amount: '15.00',
      transaction_type: 'sale',
      created_at: new Date('2024-01-10')
    }).returning().execute();

    // Refund transaction
    await db.insert(transactionsTable).values({
      customer_id: customer[0].id,
      seller_id: seller[0].id,
      total_amount: '15.00',
      transaction_type: 'refund',
      created_at: new Date('2024-01-11')
    }).execute();

    await db.insert(transactionItemsTable).values({
      transaction_id: saleTransaction[0].id,
      product_id: product[0].id,
      quantity: 1,
      unit_price: '15.00',
      subtotal: '15.00'
    }).execute();

    const result = await getSalesAnalytics(
      new Date('2024-01-01'),
      new Date('2024-01-31')
    );

    // Should only count the sale, not the refund
    expect(result.total_sales).toBe(15);
    expect(result.total_transactions).toBe(1);
  });

  it('should handle transactions without customers', async () => {
    // Create test data
    const seller = await db.insert(usersTable).values({
      username: 'seller1',
      password_hash: 'hash',
      full_name: 'Seller One',
      role: 'mobile_rider'
    }).returning().execute();

    const product = await db.insert(productsTable).values({
      name: 'Anonymous Product',
      description: 'Product for anonymous sale',
      price: '12.00',
      category: 'Test'
    }).returning().execute();

    // Transaction without customer
    const transaction = await db.insert(transactionsTable).values({
      customer_id: null,
      seller_id: seller[0].id,
      total_amount: '12.00',
      transaction_type: 'sale',
      created_at: new Date('2024-01-05')
    }).returning().execute();

    await db.insert(transactionItemsTable).values({
      transaction_id: transaction[0].id,
      product_id: product[0].id,
      quantity: 1,
      unit_price: '12.00',
      subtotal: '12.00'
    }).execute();

    const result = await getSalesAnalytics(
      new Date('2024-01-01'),
      new Date('2024-01-31')
    );

    expect(result.total_sales).toBe(12);
    expect(result.total_transactions).toBe(1);
    expect(result.best_selling_product).toBe('Anonymous Product');
    expect(result.top_customer).toBeNull(); // No customer data for anonymous sales
  });
});
