
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { StockAssignment } from '../../../../server/src/schema';

interface RiderStockProps {
  riderId: number;
}

export function RiderStock({ riderId }: RiderStockProps) {
  const [stockAssignments, setStockAssignments] = useState<StockAssignment[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadStock = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getRiderStock.query({ riderId });
      setStockAssignments(result);
    } catch (error) {
      console.error('Failed to load rider stock:', error);
    } finally {
      setIsLoading(false);
    }
  }, [riderId]);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'reconciled': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const totalAssigned = stockAssignments.reduce((sum, assignment) => sum + assignment.assigned_quantity, 0);
  const totalRemaining = stockAssignments.reduce((sum, assignment) => sum + assignment.remaining_quantity, 0);
  const totalSold = totalAssigned - totalRemaining;

  return (
    <div className="space-y-6">
      {/* Stock Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📦</span>
              <span>Assigned</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalAssigned}</div>
            <p className="text-blue-100 text-sm">Total products assigned</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>✅</span>
              <span>Sold</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalSold}</div>
            <p className="text-green-100 text-sm">Products sold today</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📊</span>
              <span>Remaining</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalRemaining}</div>
            <p className="text-orange-100 text-sm">Products left to sell</p>
          </CardContent>
        </Card>
      </div>

      {/* Stock Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>📋</span>
            <span>My Stock Assignments</span>
          </CardTitle>
          <CardDescription>
            Your current stock assignments and status
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-2xl mb-4">⏳</div>
              <p>Loading your stock...</p>
            </div>
          ) : stockAssignments.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📦</div>
              <h3 className="text-lg font-medium mb-2">No Stock Assigned</h3>
              <p className="text-gray-600 mb-4">
                No stock has been assigned to you today. Please contact your manager.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Product ID</th>
                    <th className="text-right p-3 font-medium">Assigned</th>
                    <th className="text-right p-3 font-medium">Remaining</th>
                    <th className="text-right p-3 font-medium">Sold</th>
                    <th className="text-center p-3 font-medium">Status</th>
                    <th className="text-right p-3 font-medium">Assignment Date</th>
                  </tr>
                </thead>
                <tbody>
                  {stockAssignments.map((assignment: StockAssignment) => {
                    const sold = assignment.assigned_quantity - assignment.remaining_quantity;
                    const sellRate = assignment.assigned_quantity > 0 
                      ? (sold / assignment.assigned_quantity * 100).toFixed(1) 
                      : '0.0';
                    
                    return (
                      <tr key={assignment.id} className="border-b hover:bg-gray-50">
                        <td className="p-3 font-medium">Product #{assignment.product_id}</td>
                        <td className="p-3 text-right font-mono">{assignment.assigned_quantity}</td>
                        <td className="p-3 text-right font-mono font-bold">
                          {assignment.remaining_quantity}
                        </td>
                        <td className="p-3 text-right">
                          <div className="font-mono font-bold">{sold}</div>
                          <div className="text-xs text-gray-500">({sellRate}%)</div>
                        </td>
                        <td className="p-3 text-center">
                          <Badge className={`${getStatusColor(assignment.status)} border-0`}>
                            {assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
                          </Badge>
                        </td>
                        <td className="p-3 text-right text-sm text-gray-600">
                          {assignment.assignment_date.toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Tip */}
      {stockAssignments.length > 0 && (
        <Card className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>💡</span>
              <span>Performance Tip</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-purple-100">
              {totalSold === 0 
                ? "Start selling to build momentum for the day! Every cup counts. ☕"
                : totalRemaining === 0
                ? "Amazing! You've sold all your assigned stock. Great work! 🎉"
                : `You're doing great! ${totalSold} sold, ${totalRemaining} to go. Keep it up! 💪`
              }
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
