
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { trpc } from '@/utils/trpc';
import type { Transaction } from '../../../../server/src/schema';

export function TransactionHistory() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filters, setFilters] = useState({
    dateFrom: '',
    dateTo: '',
    transactionType: 'all',
    minAmount: '',
    maxAmount: ''
  });

  const loadTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      // Load all transactions (manager can see all)
      const result = await trpc.getTransactions.query();
      setTransactions(result);
      setFilteredTransactions(result);
    } catch (error) {
      console.error('Failed to load transactions:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  // Filter transactions based on criteria
  useEffect(() => {
    let filtered = [...transactions];

    // Date range filter
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filtered = filtered.filter(t => t.created_at >= fromDate);
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999); // End of day
      filtered = filtered.filter(t => t.created_at <= toDate);
    }

    // Transaction type filter
    if (filters.transactionType !== 'all') {
      filtered = filtered.filter(t => t.transaction_type === filters.transactionType);
    }

    // Amount range filter
    if (filters.minAmount) {
      const minAmount = parseFloat(filters.minAmount);
      filtered = filtered.filter(t => t.total_amount >= minAmount);
    }
    if (filters.maxAmount) {
      const maxAmount = parseFloat(filters.maxAmount);
      filtered = filtered.filter(t => t.total_amount <= maxAmount);
    }

    setFilteredTransactions(filtered);
  }, [transactions, filters]);

  const resetFilters = () => {
    setFilters({
      dateFrom: '',
      dateTo: '',
      transactionType: 'all',
      minAmount: '',
      maxAmount: ''
    });
  };

  const exportTransactions = () => {
    // Simple CSV export
    const headers = ['Date', 'Type', 'Customer ID', 'Seller ID', 'Amount', 'Points Earned', 'Points Used'];
    const csvContent = [
      headers.join(','),
      ...filteredTransactions.map((t: Transaction) => [
        t.created_at.toISOString(),
        t.transaction_type,
        t.customer_id || '',
        t.seller_id,
        t.total_amount,
        t.loyalty_points_earned,
        t.loyalty_points_used
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'sale': return 'bg-green-100 text-green-800';
      case 'refund': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Calculate summary statistics
  const totalSales = filteredTransactions
    .filter(t => t.transaction_type === 'sale')
    .reduce((sum, t) => sum + t.total_amount, 0);
  const totalRefunds = filteredTransactions
    .filter(t => t.transaction_type === 'refund')
    .reduce((sum, t) => sum + t.total_amount, 0);
  const netRevenue = totalSales - totalRefunds;
  const salesTransactions = filteredTransactions.filter(t => t.transaction_type === 'sale');
  const avgTransaction = salesTransactions.length > 0 ? totalSales / salesTransactions.length : 0;

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>🔍</span>
            <span>Transaction Filters</span>
          </CardTitle>
          <CardDescription>
            Filter and search through transaction history
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dateFrom">From Date</Label>
              <Input
                id="dateFrom"
                type="date"
                value={filters.dateFrom}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFilters((prev: typeof filters) => ({ ...prev, dateFrom: e.target.value }))
                }
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dateTo">To Date</Label>
              <Input
                id="dateTo"
                type="date"
                value={filters.dateTo}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFilters((prev: typeof filters) => ({ ...prev, dateTo: e.target.value }))
                }
              />
            </div>
            
            <div className="space-y-2">
              <Label>Transaction Type</Label>
              <Select value={filters.transactionType} onValueChange={(value: string) => 
                setFilters((prev: typeof filters) => ({ ...prev, transactionType: value }))
              }>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="sale">Sales Only</SelectItem>
                  <SelectItem value="refund">Refunds Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="minAmount">Min Amount</Label>
              <Input
                id="minAmount"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={filters.minAmount}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFilters((prev: typeof filters) => ({ ...prev, minAmount: e.target.value }))
                }
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="maxAmount">Max Amount</Label>
              <Input
                id="maxAmount"
                type="number"
                step="0.01"
                placeholder="999.99"
                value={filters.maxAmount}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFilters((prev: typeof filters) => ({ ...prev, maxAmount: e.target.value }))
                }
              />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2 mt-4">
            <Button variant="outline" onClick={resetFilters}>
              Clear Filters
            </Button>
            <Button variant="outline" onClick={exportTransactions} disabled={filteredTransactions.length === 0}>
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>💰</span>
              <span>Total Sales</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${totalSales.toFixed(2)}</div>
            <p className="text-green-100 text-sm">From {salesTransactions.length} sales</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>↩️</span>
              <span>Refunds</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${totalRefunds.toFixed(2)}</div>
            <p className="text-red-100 text-sm">From {filteredTransactions.filter(t => t.transaction_type === 'refund').length} refunds</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📊</span>
              <span>Net Revenue</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${netRevenue.toFixed(2)}</div>
            <p className="text-blue-100 text-sm">Sales minus refunds</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📈</span>
              <span>Avg Sale</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${avgTransaction.toFixed(2)}</div>
            <p className="text-purple-100 text-sm">Per transaction</p>
          </CardContent>
        </Card>
      </div>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span>💳</span>
              <span>Transaction History</span>
            </div>
            <Badge variant="secondary">
              {filteredTransactions.length} of {transactions.length} transactions
            </Badge>
          </CardTitle>
          <CardDescription>
            Complete transaction history with filtering
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-2xl mb-4">⏳</div>
              <p>Loading transactions...</p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">💳</div>
              <h3 className="text-lg font-medium mb-2">No Transactions Found</h3>
              <p className="text-gray-600 mb-4">
                {transactions.length === 0 
                  ? "No transactions have been recorded yet."
                  : "No transactions match your current filters. Try adjusting the filter criteria."
                }
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Date & Time</th>
                    <th className="text-center p-3 font-medium">Type</th>
                    <th className="text-left p-3 font-medium">Customer</th>
                    <th className="text-left p-3 font-medium">Seller</th>
                    <th className="text-right p-3 font-medium">Amount</th>
                    <th className="text-right p-3 font-medium">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((transaction: Transaction) => (
                    <tr key={transaction.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div className="font-mono text-sm">
                          {transaction.created_at.toLocaleDateString()}
                        </div>
                        <div className="font-mono text-xs text-gray-600">
                          {transaction.created_at.toLocaleTimeString()}
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <Badge className={`${getTransactionTypeColor(transaction.transaction_type)} border-0`}>
                          {transaction.transaction_type.charAt(0).toUpperCase() + transaction.transaction_type.slice(1)}
                        </Badge>
                      </td>
                      <td className="p-3">
                        {transaction.customer_id ? (
                          <span className="font-medium">Customer #{transaction.customer_id}</span>
                        ) : (
                          <span className="text-gray-500 italic">Walk-in</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className="font-medium">Seller #{transaction.seller_id}</span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="font-bold font-mono text-lg">
                          ${transaction.total_amount.toFixed(2)}
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        <div className="text-sm">
                          {transaction.loyalty_points_earned > 0 && (
                            <div className="text-green-600 font-medium">
                              +{transaction.loyalty_points_earned} earned
                            </div>
                          )}
                          {transaction.loyalty_points_used > 0 && (
                            <div className="text-blue-600 font-medium">
                              -{transaction.loyalty_points_used} used
                            </div>
                          )}
                          {transaction.loyalty_points_earned === 0 && transaction.loyalty_points_used === 0 && (
                            <div className="text-gray-400">No points</div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
