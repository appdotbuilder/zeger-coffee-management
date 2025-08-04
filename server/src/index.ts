
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createUserInputSchema,
  createProductInputSchema,
  createCustomerInputSchema,
  updateInventoryInputSchema,
  createStockAssignmentInputSchema,
  createTransactionInputSchema,
  createReconciliationInputSchema,
  approveReconciliationInputSchema
} from './schema';

// Import handlers
import { createUser } from './handlers/create_user';
import { createProduct } from './handlers/create_product';
import { getProducts } from './handlers/get_products';
import { createCustomer } from './handlers/create_customer';
import { getCustomers } from './handlers/get_customers';
import { updateInventory } from './handlers/update_inventory';
import { getInventory } from './handlers/get_inventory';
import { createStockAssignment } from './handlers/create_stock_assignment';
import { getRiderStock } from './handlers/get_rider_stock';
import { createTransaction } from './handlers/create_transaction';
import { getTransactions } from './handlers/get_transactions';
import { createReconciliation } from './handlers/create_reconciliation';
import { getReconciliations } from './handlers/get_reconciliations';
import { approveReconciliation } from './handlers/approve_reconciliation';
import { getSalesAnalytics } from './handlers/get_sales_analytics';
import { getRiderPerformance } from './handlers/get_rider_performance';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User management
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),

  // Product management
  createProduct: publicProcedure
    .input(createProductInputSchema)
    .mutation(({ input }) => createProduct(input)),

  getProducts: publicProcedure
    .query(() => getProducts()),

  // Customer management
  createCustomer: publicProcedure
    .input(createCustomerInputSchema)
    .mutation(({ input }) => createCustomer(input)),

  getCustomers: publicProcedure
    .query(() => getCustomers()),

  // Inventory management
  updateInventory: publicProcedure
    .input(updateInventoryInputSchema)
    .mutation(({ input }) => updateInventory(input)),

  getInventory: publicProcedure
    .query(() => getInventory()),

  // Stock assignment management
  createStockAssignment: publicProcedure
    .input(createStockAssignmentInputSchema)
    .mutation(({ input }) => createStockAssignment(input)),

  getRiderStock: publicProcedure
    .input(z.object({ riderId: z.number() }))
    .query(({ input }) => getRiderStock(input.riderId)),

  // Transaction/POS system
  createTransaction: publicProcedure
    .input(z.object({ sellerId: z.number(), transaction: createTransactionInputSchema }))
    .mutation(({ input }) => createTransaction(input.sellerId, input.transaction)),

  getTransactions: publicProcedure
    .input(z.object({ sellerId: z.number().optional() }).optional())
    .query(({ input }) => getTransactions(input?.sellerId)),

  // Daily reconciliation
  createReconciliation: publicProcedure
    .input(z.object({ riderId: z.number(), reconciliation: createReconciliationInputSchema }))
    .mutation(({ input }) => createReconciliation(input.riderId, input.reconciliation)),

  getReconciliations: publicProcedure
    .input(z.object({ riderId: z.number().optional() }).optional())
    .query(({ input }) => getReconciliations(input?.riderId)),

  approveReconciliation: publicProcedure
    .input(z.object({ managerId: z.number(), approval: approveReconciliationInputSchema }))
    .mutation(({ input }) => approveReconciliation(input.managerId, input.approval)),

  // Analytics and reporting
  getSalesAnalytics: publicProcedure
    .input(z.object({ 
      startDate: z.coerce.date(), 
      endDate: z.coerce.date() 
    }))
    .query(({ input }) => getSalesAnalytics(input.startDate, input.endDate)),

  getRiderPerformance: publicProcedure
    .input(z.object({ 
      startDate: z.coerce.date(), 
      endDate: z.coerce.date() 
    }))
    .query(({ input }) => getRiderPerformance(input.startDate, input.endDate)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Zeger Coffee TRPC server listening at port: ${port}`);
}

start();
