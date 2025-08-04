
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { Transaction } from '../../../../server/src/schema';

interface RiderTransactionsProps {
  sellerId: number;
}

export function RiderTransactions({ sellerId }: RiderTransactionsProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      // Load transactions for this specific rider
      const result = await trpc.getTransactions.query({ sellerId });
      setTransactions(result);
    } catch (error) {
      console.error('Failed to load transactions:', error);
    } finally {
      setIsLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  // Calculate today's performance
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTransactions = transactions.filter(t => {
    const transactionDate = new Date(t.created_at);
    transactionDate.setHours(0, 0, 0, 0);
    return transactionDate.getTime() === today.getTime();
  });

  const todaySales = todayTransactions
    .filter(t => t.transaction_type === 'sale')
    .reduce((sum, t) => sum + t.total_amount, 0);
  
  const todayCount = todayTransactions.filter(t => t.transaction_type === 'sale').length;
  const avgSale = todayCount > 0 ? todaySales / todayCount : 0;

  // This week's performance
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay()); // Start of week
  const weekTransactions = transactions.filter(t => t.created_at >= weekStart);
  const weekSales = weekTransactions
    .filter(t => t.transaction_type === 'sale')
    .reduce((sum, t) => sum + t.total_amount, 0);

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'sale': return 'bg-green-100 text-green-800';
      case 'refund': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Performance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>💰</span>
              <span>Today's Sales</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${todaySales.toFixed(2)}</div>
            <p className="text-green-100 text-sm">{todayCount} transactions</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📊</span>
              <span>Average Sale</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${avgSale.toFixed(2)}</div>
            <p className="text-blue-100 text-sm">Per transaction</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📅</span>
              <span>This Week</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${weekSales.toFixed(2)}</div>
            <p className="text-purple-100 text-sm">Weekly total</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>🏆</span>
              <span>All Time</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              ${transactions.filter(t => t.transaction_type === 'sale').reduce((sum, t) => sum + t.total_amount, 0).toFixed(2)}
            </div>
            <p className="text-orange-100 text-sm">Total sales</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>📋</span>
            <span>My Sales History</span>
          </CardTitle>
          <CardDescription>
            Your recent sales transactions and performance
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-2xl mb-4">⏳</div>
              <p>Loading your sales...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">💳</div>
              <h3 className="text-lg font-medium mb-2">No Sales Yet</h3>
              <p className="text-gray-600 mb-4">
                Your sales transactions will appear here. Start selling to see your performance!
              </p>
              <p className="text-sm text-blue-600">
                
                💡 Each sale helps build your daily performance metrics and counts toward your targets.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Today's Transactions First */}
              {todayTransactions.length > 0 && (
                <div>
                  <h3 className="font-semibold text-lg mb-3 flex items-center space-x-2">
                    <span>📅</span>
                    <span>Today's Sales ({todayTransactions.length})</span>
                  </h3>
                  <div className="space-y-2">
                    {todayTransactions.map((transaction: Transaction) => (
                      <Card key={transaction.id} className="bg-green-50 border-green-200">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center space-x-3">
                              <Badge className={`${getTransactionTypeColor(transaction.transaction_type)} border-0`}>
                                {transaction.transaction_type}
                              </Badge>
                              <div>
                                <div className="font-medium">
                                  {transaction.customer_id ? `Customer #${transaction.customer_id}` : 'Walk-in customer'}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {transaction.created_at.toLocaleTimeString()}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-lg text-green-600">
                                ${transaction.total_amount.toFixed(2)}
                              </div>
                              {transaction.loyalty_points_earned > 0 && (
                                <div className="text-xs text-amber-600">
                                  +{transaction.loyalty_points_earned} points earned
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Previous Transactions */}
              {transactions.filter(t => {
                const transactionDate = new Date(t.created_at);
                transactionDate.setHours(0, 0, 0, 0);
                return transactionDate.getTime() !== today.getTime();
              }).length > 0 && (
                <div>
                  <h3 className="font-semibold text-lg mb-3 flex items-center space-x-2 mt-6">
                    <span>📜</span>
                    <span>Previous Sales</span>
                  </h3>
                  <div className="space-y-2">
                    {transactions
                      .filter(t => {
                        const transactionDate = new Date(t.created_at);
                        transactionDate.setHours(0, 0, 0, 0);
                        return transactionDate.getTime() !== today.getTime();
                      })
                      .slice(0, 10) // Show last 10 previous transactions
                      .map((transaction: Transaction) => (
                        <Card key={transaction.id} className="hover:shadow-sm transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center space-x-3">
                                <Badge className={`${getTransactionTypeColor(transaction.transaction_type)} border-0`}>
                                  {transaction.transaction_type}
                                </Badge>
                                <div>
                                  <div className="font-medium">
                                    {transaction.customer_id ? `Customer #${transaction.customer_id}` : 'Walk-in customer'}
                                  </div>
                                  <div className="text-sm text-gray-600">
                                    {transaction.created_at.toLocaleDateString()} at {transaction.created_at.toLocaleTimeString()}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-bold text-lg">
                                  ${transaction.total_amount.toFixed(2)}
                                </div>
                                {transaction.loyalty_points_earned > 0 && (
                                  <div className="text-xs text-amber-600">
                                    +{transaction.loyalty_points_earned} points
                                  </div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Encouragement */}
      {transactions.length > 0 && (
        <Card className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>🎉</span>
              <span>Keep Up The Great Work!</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-blue-100">
              <div>
                <h4 className="font-medium mb-2">📈 Sales Progress</h4>
                <p className="text-sm">
                  {todayCount === 0 
                    ? "Ready to start your sales day? Every coffee counts!"
                    : todayCount < 5 
                    ? "Great start! Keep building momentum with more sales."
                    : todayCount < 10
                    ? "Excellent progress! You're having a productive day."
                    : "Outstanding performance! You're crushing your sales goals! 🚀"
                  }
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">💡 Pro Tips</h4>
                <p className="text-sm">
                  {avgSale < 5 
                    ? "Try suggesting add-ons to increase your average sale value."
                    : avgSale < 10
                    ? "Great average sale! Consider promoting premium products."
                    : "Fantastic average sale value! You're maximizing every transaction."
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
