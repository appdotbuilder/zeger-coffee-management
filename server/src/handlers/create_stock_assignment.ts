
import { db } from '../db';
import { stockAssignmentsTable, inventoryTable, usersTable, productsTable } from '../db/schema';
import { type CreateStockAssignmentInput, type StockAssignment } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createStockAssignment(input: CreateStockAssignmentInput): Promise<StockAssignment[]> {
  try {
    // Verify rider exists and is a mobile_rider
    const rider = await db.select()
      .from(usersTable)
      .where(and(
        eq(usersTable.id, input.rider_id),
        eq(usersTable.role, 'mobile_rider'),
        eq(usersTable.is_active, true)
      ))
      .execute();

    if (rider.length === 0) {
      throw new Error('Rider not found or not an active mobile rider');
    }

    // Verify all products exist and are active
    const productIds = input.assignments.map(a => a.product_id);
    const products = await db.select()
      .from(productsTable)
      .where(eq(productsTable.is_active, true))
      .execute();

    const activeProductIds = new Set(products.map(p => p.id));
    for (const productId of productIds) {
      if (!activeProductIds.has(productId)) {
        throw new Error(`Product with ID ${productId} not found or not active`);
      }
    }

    // Check inventory availability for each product
    for (const assignment of input.assignments) {
      const inventory = await db.select()
        .from(inventoryTable)
        .where(eq(inventoryTable.product_id, assignment.product_id))
        .execute();

      if (inventory.length === 0) {
        throw new Error(`No inventory record found for product ${assignment.product_id}`);
      }

      const availableStock = inventory[0].central_stock - inventory[0].total_assigned;
      if (availableStock < assignment.quantity) {
        throw new Error(`Insufficient stock for product ${assignment.product_id}. Available: ${availableStock}, Requested: ${assignment.quantity}`);
      }
    }

    // Create stock assignments and update inventory
    const createdAssignments: StockAssignment[] = [];
    const assignmentDate = new Date();

    // Create each stock assignment
    for (const assignment of input.assignments) {
      // Insert stock assignment
      const stockAssignmentResult = await db.insert(stockAssignmentsTable)
        .values({
          rider_id: input.rider_id,
          product_id: assignment.product_id,
          assigned_quantity: assignment.quantity,
          remaining_quantity: assignment.quantity,
          status: 'assigned',
          assignment_date: assignmentDate
        })
        .returning()
        .execute();

      // Get current inventory to update total_assigned
      const currentInventory = await db.select()
        .from(inventoryTable)
        .where(eq(inventoryTable.product_id, assignment.product_id))
        .execute();

      const newTotalAssigned = currentInventory[0].total_assigned + assignment.quantity;

      // Update inventory to reflect assigned quantity
      await db.update(inventoryTable)
        .set({
          total_assigned: newTotalAssigned,
          updated_at: new Date()
        })
        .where(eq(inventoryTable.product_id, assignment.product_id))
        .execute();

      // Convert the result to match our schema type
      const stockAssignment = stockAssignmentResult[0];
      createdAssignments.push({
        ...stockAssignment,
        status: stockAssignment.status as 'pending' | 'assigned' | 'reconciled'
      });
    }

    return createdAssignments;
  } catch (error) {
    console.error('Stock assignment creation failed:', error);
    throw error;
  }
}
