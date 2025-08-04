
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable } from '../db/schema';
import { type CreateCustomerInput } from '../schema';
import { createCustomer } from '../handlers/create_customer';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateCustomerInput = {
  name: 'John Doe',
  phone: '1234567890',
  email: 'john@example.com'
};

// Test input without optional email
const testInputNoEmail: CreateCustomerInput = {
  name: 'Jane Smith',
  phone: '0987654321'
};

describe('createCustomer', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a customer with email', async () => {
    const result = await createCustomer(testInput);

    // Basic field validation
    expect(result.name).toEqual('John Doe');
    expect(result.phone).toEqual('1234567890');
    expect(result.email).toEqual('john@example.com');
    expect(result.loyalty_points).toEqual(0);
    expect(result.total_purchases).toEqual(0);
    expect(typeof result.total_purchases).toEqual('number');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a customer without email', async () => {
    const result = await createCustomer(testInputNoEmail);

    expect(result.name).toEqual('Jane Smith');
    expect(result.phone).toEqual('0987654321');
    expect(result.email).toBeNull();
    expect(result.loyalty_points).toEqual(0);
    expect(result.total_purchases).toEqual(0);
    expect(typeof result.total_purchases).toEqual('number');
    expect(result.id).toBeDefined();
  });

  it('should save customer to database', async () => {
    const result = await createCustomer(testInput);

    // Query using proper drizzle syntax
    const customers = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, result.id))
      .execute();

    expect(customers).toHaveLength(1);
    expect(customers[0].name).toEqual('John Doe');
    expect(customers[0].phone).toEqual('1234567890');
    expect(customers[0].email).toEqual('john@example.com');
    expect(customers[0].loyalty_points).toEqual(0);
    expect(parseFloat(customers[0].total_purchases)).toEqual(0);
    expect(customers[0].created_at).toBeInstanceOf(Date);
    expect(customers[0].updated_at).toBeInstanceOf(Date);
  });

  it('should enforce unique phone constraint', async () => {
    // Create first customer
    await createCustomer(testInput);

    // Try to create another customer with same phone
    const duplicateInput: CreateCustomerInput = {
      name: 'Different Name',
      phone: '1234567890', // Same phone number
      email: 'different@example.com'
    };

    await expect(createCustomer(duplicateInput)).rejects.toThrow(/unique/i);
  });

  it('should handle null email properly in database', async () => {
    const result = await createCustomer(testInputNoEmail);

    const customers = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, result.id))
      .execute();

    expect(customers[0].email).toBeNull();
  });
});
