
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { trpc } from '@/utils/trpc';
import type { SalesAnalytics, RiderPerformance } from '../../../../server/src/schema';

export function SalesAnalytics() {
  const [analytics, setAnalytics] = useState<SalesAnalytics | null>(null);
  const [riderPerformance, setRiderPerformance] = useState<RiderPerformance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days ago
    endDate: new Date().toISOString().split('T')[0] // today
  });

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    try {
      const start = new Date(dateRange.startDate);
      const end = new Date(dateRange.endDate);
      
      const [analyticsResult, performanceResult] = await Promise.all([
        trpc.getSalesAnalytics.query({ startDate: start, endDate: end }),
        trpc.getRiderPerformance.query({ startDate: start, endDate: end })
      ]);
      
      setAnalytics(analyticsResult);
      setRiderPerformance(performanceResult);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-6">
      {/* Date Range Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>📊</span>
            <span>Sales Analytics</span>
          </CardTitle>
          <CardDescription>
            Comprehensive view of your coffee business performance
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={dateRange.startDate}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setDateRange((prev: typeof dateRange) => ({ ...prev, startDate: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={dateRange.endDate}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setDateRange((prev: typeof dateRange) => ({ ...prev, endDate: e.target.value }))
                }
              />
            </div>
            <Button onClick={loadAnalytics} disabled={isLoading} className="bg-amber-600 hover:bg-amber-700">
              {isLoading ? 'Loading...' : 'Update Analytics'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Overview */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center space-x-2">
                <span>💰</span>
                <span>Total Sales</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">${analytics.total_sales.toFixed(2)}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center space-x-2">
                <span>🛒</span>
                <span>Transactions</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.total_transactions}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center space-x-2">
                <span>⭐</span>
                <span>Best Seller</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold truncate">
                {analytics.best_selling_product || 'No data'}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center space-x-2">
                <span>👑</span>
                <span>Top Customer</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold truncate">
                {analytics.top_customer || 'No data'}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Rider Performance */}
      {riderPerformance.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>🚴</span>
              <span>Rider Performance</span>
            </CardTitle>
            <CardDescription>
              Performance metrics for mobile riders
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Rider</th>
                    <th className="text-right p-3 font-medium">Sales</th>
                    <th className="text-right p-3 font-medium">Transactions</th>
                    <th className="text-right p-3 font-medium">Stock Value</th>
                    <th className="text-right p-3 font-medium">Reconciliation Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {riderPerformance.map((rider: RiderPerformance) => (
                    <tr key={rider.rider_id} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-medium">{rider.rider_name}</td>
                      <td className="p-3 text-right">${rider.total_sales.toFixed(2)}</td>
                      <td className="p-3 text-right">{rider.total_transactions}</td>
                      <td className="p-3 text-right">${rider.assigned_stock_value.toFixed(2)}</td>
                      <td className="p-3 text-right">
                        <span className={`px-2 py-1 rounded text-sm ${
                          rider.reconciliation_rate >= 0.9 
                            ? 'bg-green-100 text-green-800' 
                            : rider.reconciliation_rate >= 0.7 
                            ? 'bg-yellow-100 text-yellow-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {(rider.reconciliation_rate * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!analytics && !isLoading && (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-lg font-medium mb-2">No Analytics Data</h3>
            <p className="text-gray-600 mb-4">
              Select a date range and click "Update Analytics" to view your business performance.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
