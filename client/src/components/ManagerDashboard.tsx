
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { User } from '../../../server/src/schema';

// Import manager components
import { InventoryManagement } from '@/components/manager/InventoryManagement';
import { ProductManagement } from '@/components/manager/ProductManagement';
import { CustomerManagement } from '@/components/manager/CustomerManagement';
import { StockAssignments } from '@/components/manager/StockAssignments';
import { TransactionHistory } from '@/components/manager/TransactionHistory';
import { ReconciliationReview } from '@/components/manager/ReconciliationReview';
import { SalesAnalytics } from '@/components/manager/SalesAnalytics';
import { POSSystem } from '@/components/manager/POSSystem';

interface ManagerDashboardProps {
  user: User;
}

export function ManagerDashboard({ user }: ManagerDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <Card className="bg-gradient-to-r from-amber-600 to-orange-600 text-white border-0">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center space-x-2">
            <span>🏢</span>
            <span>Manager Dashboard</span>
          </CardTitle>
          <CardDescription className="text-amber-100">
            Welcome back, {user.full_name}! Manage your coffee empire from here.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8 gap-1 bg-white/80 backdrop-blur-sm p-1">
          <TabsTrigger value="overview" className="text-xs data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            📊 Overview
          </TabsTrigger>
          <TabsTrigger value="pos" className="text-xs data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            💳 POS
          </TabsTrigger>
          <TabsTrigger value="inventory" className="text-xs data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            📦 Inventory
          </TabsTrigger>
          <TabsTrigger value="products" className="text-xs data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            ☕ Products
          </TabsTrigger>
          <TabsTrigger value="customers" className="text-xs data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            👥 Customers
          </TabsTrigger>
          <TabsTrigger value="assignments" className="text-xs data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            📋 Assignments
          </TabsTrigger>
          <TabsTrigger value="transactions" className="text-xs data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            💰 Transactions
          </TabsTrigger>
          <TabsTrigger value="reconciliation" className="text-xs data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            ✅ Review
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <SalesAnalytics />
        </TabsContent>

        <TabsContent value="pos">
          <POSSystem sellerId={user.id} />
        </TabsContent>

        <TabsContent value="inventory">
          <InventoryManagement />
        </TabsContent>

        <TabsContent value="products">
          <ProductManagement />
        </TabsContent>

        <TabsContent value="customers">
          <CustomerManagement />
        </TabsContent>

        <TabsContent value="assignments">
          <StockAssignments />
        </TabsContent>

        <TabsContent value="transactions">
          <TransactionHistory />
        </TabsContent>

        <TabsContent value="reconciliation">
          <ReconciliationReview />
        </TabsContent>
      </Tabs>
    </div>
  );
}
