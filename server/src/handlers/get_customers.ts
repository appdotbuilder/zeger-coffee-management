
import { db } from '../db';
import { customersTable } from '../db/schema';
import { type Customer } from '../schema';

export async function getCustomers(): Promise<Customer[]> {
  try {
    const results = await db.select()
      .from(customersTable)
      .execute();

    // Convert numeric fields back to numbers
    return results.map(customer => ({
      ...customer,
      total_purchases: parseFloat(customer.total_purchases)
    }));
  } catch (error) {
    console.error('Failed to fetch customers:', error);
    throw error;
  }
}
