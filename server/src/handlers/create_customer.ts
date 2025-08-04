
import { db } from '../db';
import { customersTable } from '../db/schema';
import { type CreateCustomerInput, type Customer } from '../schema';

export const createCustomer = async (input: CreateCustomerInput): Promise<Customer> => {
  try {
    // Insert customer record
    const result = await db.insert(customersTable)
      .values({
        name: input.name,
        phone: input.phone,
        email: input.email || null
        // loyalty_points and total_purchases have defaults (0)
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const customer = result[0];
    return {
      ...customer,
      total_purchases: parseFloat(customer.total_purchases) // Convert string back to number
    };
  } catch (error) {
    console.error('Customer creation failed:', error);
    throw error;
  }
};
