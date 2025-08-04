
import { z } from 'zod';

// Enums
export const userRoleSchema = z.enum(['central_manager', 'mobile_rider']);
export const transactionTypeSchema = z.enum(['sale', 'refund']);
export const stockAssignmentStatusSchema = z.enum(['pending', 'assigned', 'reconciled']);
export const reconciliationStatusSchema = z.enum(['pending', 'approved', 'rejected']);

// User schemas
export const userSchema = z.object({
  id: z.number(),
  username: z.string(),
  full_name: z.string(),
  role: userRoleSchema,
  phone: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

export const createUserInputSchema = z.object({
  username: z.string().min(3),
  full_name: z.string().min(1),
  role: userRoleSchema,
  phone: z.string().nullable().optional(),
  password: z.string().min(6)
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

// Product schemas
export const productSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number(),
  category: z.string(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Product = z.infer<typeof productSchema>;

export const createProductInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  price: z.number().positive(),
  category: z.string().min(1)
});

export type CreateProductInput = z.infer<typeof createProductInputSchema>;

// Customer schemas
export const customerSchema = z.object({
  id: z.number(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  loyalty_points: z.number().int(),
  total_purchases: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Customer = z.infer<typeof customerSchema>;

export const createCustomerInputSchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(10),
  email: z.string().email().nullable().optional()
});

export type CreateCustomerInput = z.infer<typeof createCustomerInputSchema>;

// Inventory schemas
export const inventorySchema = z.object({
  id: z.number(),
  product_id: z.number(),
  central_stock: z.number().int(),
  total_assigned: z.number().int(),
  total_sold: z.number().int(),
  updated_at: z.coerce.date()
});

export type Inventory = z.infer<typeof inventorySchema>;

export const updateInventoryInputSchema = z.object({
  product_id: z.number(),
  quantity_change: z.number().int()
});

export type UpdateInventoryInput = z.infer<typeof updateInventoryInputSchema>;

// Stock assignment schemas
export const stockAssignmentSchema = z.object({
  id: z.number(),
  rider_id: z.number(),
  product_id: z.number(),
  assigned_quantity: z.number().int(),
  remaining_quantity: z.number().int(),
  status: stockAssignmentStatusSchema,
  assignment_date: z.coerce.date(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type StockAssignment = z.infer<typeof stockAssignmentSchema>;

export const createStockAssignmentInputSchema = z.object({
  rider_id: z.number(),
  assignments: z.array(z.object({
    product_id: z.number(),
    quantity: z.number().int().positive()
  }))
});

export type CreateStockAssignmentInput = z.infer<typeof createStockAssignmentInputSchema>;

// Transaction schemas
export const transactionSchema = z.object({
  id: z.number(),
  customer_id: z.number().nullable(),
  seller_id: z.number(),
  total_amount: z.number(),
  transaction_type: transactionTypeSchema,
  loyalty_points_earned: z.number().int(),
  loyalty_points_used: z.number().int(),
  created_at: z.coerce.date()
});

export type Transaction = z.infer<typeof transactionSchema>;

export const transactionItemSchema = z.object({
  id: z.number(),
  transaction_id: z.number(),
  product_id: z.number(),
  quantity: z.number().int(),
  unit_price: z.number(),
  subtotal: z.number()
});

export type TransactionItem = z.infer<typeof transactionItemSchema>;

export const createTransactionInputSchema = z.object({
  customer_id: z.number().nullable().optional(),
  items: z.array(z.object({
    product_id: z.number(),
    quantity: z.number().int().positive()
  })),
  loyalty_points_used: z.number().int().nonnegative().optional()
});

export type CreateTransactionInput = z.infer<typeof createTransactionInputSchema>;

// Daily reconciliation schemas
export const dailyReconciliationSchema = z.object({
  id: z.number(),
  rider_id: z.number(),
  reconciliation_date: z.coerce.date(),
  total_sales_amount: z.number(),
  total_transactions: z.number().int(),
  stock_photo_url: z.string(),
  cash_photo_url: z.string(),
  notes: z.string().nullable(),
  status: reconciliationStatusSchema,
  approved_by: z.number().nullable(),
  approved_at: z.coerce.date().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type DailyReconciliation = z.infer<typeof dailyReconciliationSchema>;

export const createReconciliationInputSchema = z.object({
  stock_photo_url: z.string().url(),
  cash_photo_url: z.string().url(),
  notes: z.string().nullable().optional()
});

export type CreateReconciliationInput = z.infer<typeof createReconciliationInputSchema>;

export const approveReconciliationInputSchema = z.object({
  reconciliation_id: z.number(),
  approved: z.boolean(),
  notes: z.string().nullable().optional()
});

export type ApproveReconciliationInput = z.infer<typeof approveReconciliationInputSchema>;

// Analytics schemas
export const salesAnalyticsSchema = z.object({
  total_sales: z.number(),
  total_transactions: z.number().int(),
  best_selling_product: z.string().nullable(),
  top_customer: z.string().nullable(),
  period_start: z.coerce.date(),
  period_end: z.coerce.date()
});

export type SalesAnalytics = z.infer<typeof salesAnalyticsSchema>;

export const riderPerformanceSchema = z.object({
  rider_id: z.number(),
  rider_name: z.string(),
  total_sales: z.number(),
  total_transactions: z.number().int(),
  assigned_stock_value: z.number(),
  reconciliation_rate: z.number(),
  period_start: z.coerce.date(),
  period_end: z.coerce.date()
});

export type RiderPerformance = z.infer<typeof riderPerformanceSchema>;
