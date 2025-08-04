
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable } from '../db/schema';
import { getCustomers } from '../handlers/get_customers';

describe('getCustomers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no customers exist', async () => {
    const result = await getCustomers();
    expect(result).toEqual([]);
  });

  it('should return all customers with correct data types', async () => {
    // Create test customers
    await db.insert(customersTable)
      .values([
        {
          name: 'John Doe',
          phone: '+1234567890',
          email: 'john@example.com',
          loyalty_points: 150,
          total_purchases: '250.75'
        },
        {
          name: 'Jane Smith',
          phone: '+0987654321',
          email: null,
          loyalty_points: 0,
          total_purchases: '0'
        }
      ])
      .execute();

    const result = await getCustomers();

    expect(result).toHaveLength(2);

    // Check first customer
    const john = result.find(c => c.name === 'John Doe');
    expect(john).toBeDefined();
    expect(john!.phone).toEqual('+1234567890');
    expect(john!.email).toEqual('john@example.com');
    expect(john!.loyalty_points).toEqual(150);
    expect(john!.total_purchases).toEqual(250.75);
    expect(typeof john!.total_purchases).toEqual('number');
    expect(john!.created_at).toBeInstanceOf(Date);
    expect(john!.updated_at).toBeInstanceOf(Date);

    // Check second customer
    const jane = result.find(c => c.name === 'Jane Smith');
    expect(jane).toBeDefined();
    expect(jane!.phone).toEqual('+0987654321');
    expect(jane!.email).toBeNull();
    expect(jane!.loyalty_points).toEqual(0);
    expect(jane!.total_purchases).toEqual(0);
    expect(typeof jane!.total_purchases).toEqual('number');
  });

  it('should handle customers with different loyalty points correctly', async () => {
    // Create customers with various loyalty points
    await db.insert(customersTable)
      .values([
        {
          name: 'High Loyalty Customer',
          phone: '+1111111111',
          loyalty_points: 1000,
          total_purchases: '5000.00'
        },
        {
          name: 'New Customer',
          phone: '+2222222222',
          loyalty_points: 0,
          total_purchases: '0.00'
        }
      ])
      .execute();

    const result = await getCustomers();

    expect(result).toHaveLength(2);
    
    const highLoyalty = result.find(c => c.loyalty_points === 1000);
    const newCustomer = result.find(c => c.loyalty_points === 0);

    expect(highLoyalty).toBeDefined();
    expect(highLoyalty!.total_purchases).toEqual(5000);
    
    expect(newCustomer).toBeDefined();
    expect(newCustomer!.total_purchases).toEqual(0);
  });
});
