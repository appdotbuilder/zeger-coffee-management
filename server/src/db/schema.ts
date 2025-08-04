
import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userRoleEnum = pgEnum('user_role', ['central_manager', 'mobile_rider']);
export const transactionTypeEnum = pgEnum('transaction_type', ['sale', 'refund']);
export const stockAssignmentStatusEnum = pgEnum('stock_assignment_status', ['pending', 'assigned', 'reconciled']);
export const reconciliationStatusEnum = pgEnum('reconciliation_status', ['pending', 'approved', 'rejected']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  password_hash: text('password_hash').notNull(),
  full_name: text('full_name').notNull(),
  role: userRoleEnum('role').notNull(),
  phone: text('phone'),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Products table
export const productsTable = pgTable('products', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  category: text('category').notNull(),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Customers table
export const customersTable = pgTable('customers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull().unique(),
  email: text('email'),
  loyalty_points: integer('loyalty_points').notNull().default(0),
  total_purchases: numeric('total_purchases', { precision: 10, scale: 2 }).notNull().default('0'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Inventory table
export const inventoryTable = pgTable('inventory', {
  id: serial('id').primaryKey(),
  product_id: integer('product_id').notNull().references(() => productsTable.id),
  central_stock: integer('central_stock').notNull().default(0),
  total_assigned: integer('total_assigned').notNull().default(0),
  total_sold: integer('total_sold').notNull().default(0),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Stock assignments table
export const stockAssignmentsTable = pgTable('stock_assignments', {
  id: serial('id').primaryKey(),
  rider_id: integer('rider_id').notNull().references(() => usersTable.id),
  product_id: integer('product_id').notNull().references(() => productsTable.id),
  assigned_quantity: integer('assigned_quantity').notNull(),
  remaining_quantity: integer('remaining_quantity').notNull(),
  status: stockAssignmentStatusEnum('status').notNull().default('pending'),
  assignment_date: timestamp('assignment_date').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Transactions table
export const transactionsTable = pgTable('transactions', {
  id: serial('id').primaryKey(),
  customer_id: integer('customer_id').references(() => customersTable.id),
  seller_id: integer('seller_id').notNull().references(() => usersTable.id),
  total_amount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  transaction_type: transactionTypeEnum('transaction_type').notNull().default('sale'),
  loyalty_points_earned: integer('loyalty_points_earned').notNull().default(0),
  loyalty_points_used: integer('loyalty_points_used').notNull().default(0),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Transaction items table
export const transactionItemsTable = pgTable('transaction_items', {
  id: serial('id').primaryKey(),
  transaction_id: integer('transaction_id').notNull().references(() => transactionsTable.id),
  product_id: integer('product_id').notNull().references(() => productsTable.id),
  quantity: integer('quantity').notNull(),
  unit_price: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
});

// Daily reconciliations table
export const dailyReconciliationsTable = pgTable('daily_reconciliations', {
  id: serial('id').primaryKey(),
  rider_id: integer('rider_id').notNull().references(() => usersTable.id),
  reconciliation_date: timestamp('reconciliation_date').notNull(),
  total_sales_amount: numeric('total_sales_amount', { precision: 10, scale: 2 }).notNull(),
  total_transactions: integer('total_transactions').notNull(),
  stock_photo_url: text('stock_photo_url').notNull(),
  cash_photo_url: text('cash_photo_url').notNull(),
  notes: text('notes'),
  status: reconciliationStatusEnum('status').notNull().default('pending'),
  approved_by: integer('approved_by').references(() => usersTable.id),
  approved_at: timestamp('approved_at'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  stockAssignments: many(stockAssignmentsTable),
  transactions: many(transactionsTable),
  reconciliations: many(dailyReconciliationsTable),
  approvedReconciliations: many(dailyReconciliationsTable),
}));

export const productsRelations = relations(productsTable, ({ many, one }) => ({
  inventory: one(inventoryTable),
  stockAssignments: many(stockAssignmentsTable),
  transactionItems: many(transactionItemsTable),
}));

export const customersRelations = relations(customersTable, ({ many }) => ({
  transactions: many(transactionsTable),
}));

export const inventoryRelations = relations(inventoryTable, ({ one }) => ({
  product: one(productsTable, {
    fields: [inventoryTable.product_id],
    references: [productsTable.id],
  }),
}));

export const stockAssignmentsRelations = relations(stockAssignmentsTable, ({ one }) => ({
  rider: one(usersTable, {
    fields: [stockAssignmentsTable.rider_id],
    references: [usersTable.id],
  }),
  product: one(productsTable, {
    fields: [stockAssignmentsTable.product_id],
    references: [productsTable.id],
  }),
}));

export const transactionsRelations = relations(transactionsTable, ({ one, many }) => ({
  customer: one(customersTable, {
    fields: [transactionsTable.customer_id],
    references: [customersTable.id],
  }),
  seller: one(usersTable, {
    fields: [transactionsTable.seller_id],
    references: [usersTable.id],
  }),
  items: many(transactionItemsTable),
}));

export const transactionItemsRelations = relations(transactionItemsTable, ({ one }) => ({
  transaction: one(transactionsTable, {
    fields: [transactionItemsTable.transaction_id],
    references: [transactionsTable.id],
  }),
  product: one(productsTable, {
    fields: [transactionItemsTable.product_id],
    references: [productsTable.id],
  }),
}));

export const dailyReconciliationsRelations = relations(dailyReconciliationsTable, ({ one }) => ({
  rider: one(usersTable, {
    fields: [dailyReconciliationsTable.rider_id],
    references: [usersTable.id],
  }),
  approver: one(usersTable, {
    fields: [dailyReconciliationsTable.approved_by],
    references: [usersTable.id],
  }),
}));

// Type exports
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
export type Product = typeof productsTable.$inferSelect;
export type NewProduct = typeof productsTable.$inferInsert;
export type Customer = typeof customersTable.$inferSelect;
export type NewCustomer = typeof customersTable.$inferInsert;
export type Inventory = typeof inventoryTable.$inferSelect;
export type NewInventory = typeof inventoryTable.$inferInsert;
export type StockAssignment = typeof stockAssignmentsTable.$inferSelect;
export type NewStockAssignment = typeof stockAssignmentsTable.$inferInsert;
export type Transaction = typeof transactionsTable.$inferSelect;
export type NewTransaction = typeof transactionsTable.$inferInsert;
export type TransactionItem = typeof transactionItemsTable.$inferSelect;
export type NewTransactionItem = typeof transactionItemsTable.$inferInsert;
export type DailyReconciliation = typeof dailyReconciliationsTable.$inferSelect;
export type NewDailyReconciliation = typeof dailyReconciliationsTable.$inferInsert;

// Export all tables for relation queries
export const tables = {
  users: usersTable,
  products: productsTable,
  customers: customersTable,
  inventory: inventoryTable,
  stockAssignments: stockAssignmentsTable,
  transactions: transactionsTable,
  transactionItems: transactionItemsTable,
  dailyReconciliations: dailyReconciliationsTable,
};
