
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { User } from '../../../server/src/schema';

// Import rider components
import { RiderStock } from '@/components/rider/RiderStock';
import { RiderPOS } from '@/components/rider/RiderPOS';
import { RiderTransactions } from '@/components/rider/RiderTransactions';
import { DailyReconciliation } from '@/components/rider/DailyReconciliation';

interface RiderDashboardProps {
  user: User;
}

export function RiderDashboard({ user }: RiderDashboardProps) {
  const [activeTab, setActiveTab] = useState('stock');

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center space-x-2">
            <span>🚴</span>
            <span>Rider Dashboard</span>
          </CardTitle>
          <CardDescription className="text-blue-100">
            Ready to roll, {user.full_name}! Let's serve some great coffee today.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 gap-1 bg-white/80 backdrop-blur-sm p-1">
          <TabsTrigger value="stock" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            📦 My Stock
          </TabsTrigger>
          <TabsTrigger value="pos" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            💳 Sell
          </TabsTrigger>
          <TabsTrigger value="transactions" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            📊 Sales
          </TabsTrigger>  
          <TabsTrigger value="reconciliation" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            ✅ End Day
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stock">
          <RiderStock riderId={user.id} />
        </TabsContent>

        <TabsContent value="pos">
          <RiderPOS sellerId={user.id} />
        </TabsContent>

        <TabsContent value="transactions">
          <RiderTransactions sellerId={user.id} />
        </TabsContent>

        <TabsContent value="reconciliation">
          <DailyReconciliation riderId={user.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
