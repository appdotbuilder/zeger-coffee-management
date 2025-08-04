
import { db } from '../db';
import { productsTable, inventoryTable } from '../db/schema';
import { type CreateProductInput, type Product } from '../schema';

export async function createProduct(input: CreateProductInput): Promise<Product> {
  try {
    // Insert product record
    const productResult = await db.insert(productsTable)
      .values({
        name: input.name,
        description: input.description || null,
        price: input.price.toString(), // Convert number to string for numeric column
        category: input.category
      })
      .returning()
      .execute();

    const insertedProduct = productResult[0];

    // Initialize inventory entry for the new product
    await db.insert(inventoryTable)
      .values({
        product_id: insertedProduct.id,
        central_stock: 0,
        total_assigned: 0,
        total_sold: 0
      })
      .execute();

    // Convert numeric fields back to numbers before returning
    return {
      ...insertedProduct,
      price: parseFloat(insertedProduct.price) // Convert string back to number
    };
  } catch (error) {
    console.error('Product creation failed:', error);
    throw error;
  }
}
