
import { db } from '../db';
import { 
  transactionsTable, 
  transactionItemsTable, 
  productsTable, 
  customersTable, 
  stockAssignmentsTable,
  inventoryTable,
  usersTable
} from '../db/schema';
import { type CreateTransactionInput, type Transaction } from '../schema';
import { eq, and, sql } from 'drizzle-orm';

export async function createTransaction(sellerId: number, input: CreateTransactionInput): Promise<Transaction> {
  return await db.transaction(async (tx) => {
    try {
      // Validate seller exists and is a mobile rider
      const seller = await tx.select()
        .from(usersTable)
        .where(and(eq(usersTable.id, sellerId), eq(usersTable.role, 'mobile_rider')))
        .execute();

      if (seller.length === 0) {
        throw new Error('Seller not found or not a mobile rider');
      }

      // Validate products exist and calculate totals
      let totalAmount = 0;
      const validatedItems = [];

      for (const item of input.items) {
        const product = await tx.select()
          .from(productsTable)
          .where(and(eq(productsTable.id, item.product_id), eq(productsTable.is_active, true)))
          .execute();

        if (product.length === 0) {
          throw new Error(`Product with id ${item.product_id} not found or inactive`);
        }

        const unitPrice = parseFloat(product[0].price);
        const subtotal = unitPrice * item.quantity;
        totalAmount += subtotal;

        validatedItems.push({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: unitPrice,
          subtotal: subtotal
        });

        // Check stock assignment availability for rider
        const stockAssignment = await tx.select()
          .from(stockAssignmentsTable)
          .where(and(
            eq(stockAssignmentsTable.rider_id, sellerId),
            eq(stockAssignmentsTable.product_id, item.product_id),
            eq(stockAssignmentsTable.status, 'assigned')
          ))
          .execute();

        if (stockAssignment.length === 0 || stockAssignment[0].remaining_quantity < item.quantity) {
          throw new Error(`Insufficient stock for product ${item.product_id}`);
        }
      }

      // Handle customer and loyalty points
      let customer = null;
      let loyaltyPointsUsed = input.loyalty_points_used || 0;
      let loyaltyPointsEarned = 0;

      if (input.customer_id) {
        const customerResult = await tx.select()
          .from(customersTable)
          .where(eq(customersTable.id, input.customer_id))
          .execute();

        if (customerResult.length === 0) {
          throw new Error('Customer not found');
        }

        customer = customerResult[0];

        // Validate loyalty points usage
        if (loyaltyPointsUsed > customer.loyalty_points) {
          throw new Error('Insufficient loyalty points');
        }

        // Calculate loyalty points earned (1 point per dollar spent)
        loyaltyPointsEarned = Math.floor(totalAmount);
      }

      // Create transaction record
      const transactionResult = await tx.insert(transactionsTable)
        .values({
          customer_id: input.customer_id || null,
          seller_id: sellerId,
          total_amount: totalAmount.toString(),
          transaction_type: 'sale',
          loyalty_points_earned: loyaltyPointsEarned,
          loyalty_points_used: loyaltyPointsUsed
        })
        .returning()
        .execute();

      const transaction = transactionResult[0];

      // Create transaction items
      for (const item of validatedItems) {
        await tx.insert(transactionItemsTable)
          .values({
            transaction_id: transaction.id,
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: item.unit_price.toString(),
            subtotal: item.subtotal.toString()
          })
          .execute();
      }

      // Update stock assignments
      for (const item of input.items) {
        await tx.update(stockAssignmentsTable)
          .set({
            remaining_quantity: sql`remaining_quantity - ${item.quantity}`,
            updated_at: new Date()
          })
          .where(and(
            eq(stockAssignmentsTable.rider_id, sellerId),
            eq(stockAssignmentsTable.product_id, item.product_id),
            eq(stockAssignmentsTable.status, 'assigned')
          ))
          .execute();
      }

      // Update inventory totals
      for (const item of input.items) {
        await tx.update(inventoryTable)
          .set({
            total_sold: sql`total_sold + ${item.quantity}`,
            updated_at: new Date()
          })
          .where(eq(inventoryTable.product_id, item.product_id))
          .execute();
      }

      // Update customer loyalty points and total purchases
      if (customer) {
        await tx.update(customersTable)
          .set({
            loyalty_points: customer.loyalty_points - loyaltyPointsUsed + loyaltyPointsEarned,
            total_purchases: sql`total_purchases + ${totalAmount}`,
            updated_at: new Date()
          })
          .where(eq(customersTable.id, customer.id))
          .execute();
      }

      return {
        ...transaction,
        total_amount: parseFloat(transaction.total_amount)
      };

    } catch (error) {
      console.error('Transaction creation failed:', error);
      throw error;
    }
  });
}
