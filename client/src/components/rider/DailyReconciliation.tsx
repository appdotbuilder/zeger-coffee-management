
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { DailyReconciliation, CreateReconciliationInput, Transaction, StockAssignment } from '../../../../server/src/schema';

interface DailyReconciliationProps {
  riderId: number;
}

export function DailyReconciliation({ riderId }: DailyReconciliationProps) {
  const [reconciliations, setReconciliations] = useState<DailyReconciliation[]>([]);
  const [todayTransactions, setTodayTransactions] = useState<Transaction[]>([]);
  const [stockAssignments, setStockAssignments] = useState<StockAssignment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<CreateReconciliationInput>({
    stock_photo_url: '',
    cash_photo_url: '',
    notes: null
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [reconciliationsResult, transactionsResult, stockResult] = await Promise.all([
        trpc.getReconciliations.query({ riderId }),
        trpc.getTransactions.query({ sellerId: riderId }),
        trpc.getRiderStock.query({ riderId })
      ]);
      
      setReconciliations(reconciliationsResult);
      setStockAssignments(stockResult);
      
      // Filter today's transactions
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTxns = transactionsResult.filter(t => {
        const txnDate = new Date(t.created_at);
        txnDate.setHours(0, 0, 0, 0);
        return txnDate.getTime() === today.getTime();
      });
      setTodayTransactions(todayTxns);
    } catch (error) {
      console.error('Failed to load reconciliation data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [riderId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Check if reconciliation already submitted for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayReconciliation = reconciliations.find(r => {
    const recDate = new Date(r.reconciliation_date);
    recDate.setHours(0, 0, 0, 0);
    return recDate.getTime() === today.getTime();
  });

  // Calculate today's totals
  const todaySales = todayTransactions
    .filter(t => t.transaction_type === 'sale')
    .reduce((sum, t) => sum + t.total_amount, 0);
  const todayTransactionCount = todayTransactions.filter(t => t.transaction_type === 'sale').length;
  const totalRemaining = stockAssignments.reduce((sum, assignment) => sum + assignment.remaining_quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.stock_photo_url || !formData.cash_photo_url) {
      alert('Please provide both stock and cash photo URLs');
      return;
    }

    setIsSubmitting(true);
    try {
      await trpc.createReconciliation.mutate({
        riderId,
        reconciliation: formData
      });

      // Reset form
      setFormData({
        stock_photo_url: '',
        cash_photo_url: '',
        notes: null
      });

      // Reload data to show the new reconciliation
      await loadData();
      
      alert('Daily reconciliation submitted successfully! 📊 Your manager will review it shortly.');
    } catch (error) {
      console.error('Failed to submit reconciliation:', error);
      alert('Failed to submit reconciliation. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Today's Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>💰</span>
              <span>Today's Sales</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${todaySales.toFixed(2)}</div>
            <p className="text-green-100 text-sm">{todayTransactionCount} transactions</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📦</span>
              <span>Stock Remaining</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalRemaining}</div>
            <p className="text-orange-100 text-sm">Items left to reconcile</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>✅</span>
              <span>Status</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {todayReconciliation ? 'Submitted' : 'Pending'}
            </div>
            <p className="text-blue-100 text-sm">
              {todayReconciliation ? 'Awaiting manager review' : 'End-of-day reconciliation needed'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Reconciliation Form */}
      {!todayReconciliation ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>📊</span>
              <span>Submit Daily Reconciliation</span>
            </CardTitle>
            <CardDescription>
              End your day by submitting photos of remaining stock and cash deposits for verification
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">
                <div className="text-2xl mb-4">⏳</div>
                <p>Loading reconciliation data...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Today's Performance Summary */}
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-medium mb-3 text-blue-900">📈 Today's Performance Summary</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-blue-700">Total Sales:</span>
                      <div className="font-bold text-blue-900">${todaySales.toFixed(2)}</div>
                    </div>
                    <div>
                      <span className="text-blue-700">Transactions:</span>
                      <div className="font-bold text-blue-900">{todayTransactionCount}</div>
                    </div>
                    <div>
                      <span className="text-blue-700">Stock Remaining:</span>
                      <div className="font-bold text-blue-900">{totalRemaining} items</div>
                    </div>
                    <div>
                      <span className="text-blue-700">Avg. Sale:</span>
                      <div className="font-bold text-blue-900">
                        ${todayTransactionCount > 0 ? (todaySales / todayTransactionCount).toFixed(2) : '0.00'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Photo Upload Requirements */}
                <div className="space-y-4">
                  <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg">
                    <h4 className="font-medium text-amber-800 mb-2">📸 Photo Requirements for Fraud Prevention</h4>
                    <ul className="text-sm text-amber-700 space-y-1">
                      <li>• Take clear photos of ALL remaining stock items</li>
                      <li>• Include a timestamp or today's newspaper in the photo</li>
                      <li>• Photograph cash deposits clearly showing denominations</li>
                      <li>• Ensure photos are well-lit and all items are visible</li>
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="stockPhoto">Stock Photo URL *</Label>
                    <Input
                      id="stockPhoto"
                      type="url"
                      placeholder="https://example.com/stock-photo.jpg"
                      value={formData.stock_photo_url}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: CreateReconciliationInput) => ({ ...prev, stock_photo_url: e.target.value }))
                      }
                      required
                    />
                    <p className="text-xs text-gray-600">Upload your photo to a service like Imgur or Google Drive and paste the public URL here</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cashPhoto">Cash Deposit Photo URL *</Label>
                    <Input
                      id="cashPhoto"
                      type="url"
                      placeholder="https://example.com/cash-photo.jpg"
                      value={formData.cash_photo_url}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: CreateReconciliationInput) => ({ ...prev, cash_photo_url: e.target.value }))
                      }
                      required
                    />
                    <p className="text-xs text-gray-600">Photo of cash to be deposited, clearly showing amounts</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Additional Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      placeholder="Any issues, observations, or additional information about today's sales..."
                      value={formData.notes || ''}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setFormData((prev: CreateReconciliationInput) => ({
                          ...prev,
                          notes: e.target.value || null
                        }))
                      }
                      rows={3}
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  disabled={isSubmitting || !formData.stock_photo_url || !formData.cash_photo_url}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {isSubmitting ? 'Submitting Reconciliation...' : 'Submit Daily Reconciliation 📊'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      ) : (
        /* Today's Reconciliation Status */
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>✅</span>
              <span>Today's Reconciliation Submitted</span>
            </CardTitle>
            <CardDescription>
              Your reconciliation has been submitted and is awaiting manager review
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">Status:</span>
                <Badge className={`${getStatusColor(todayReconciliation.status)} border-0`}>
                  {todayReconciliation.status.charAt(0).toUpperCase() + todayReconciliation.status.slice(1)}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-gray-600">Sales Amount:</span>
                  <div className="font-bold text-green-600">${todayReconciliation.total_sales_amount.toFixed(2)}</div>
                </div>
                <div>
                  <span className="text-gray-600">Transactions:</span>
                  <div className="font-bold">{todayReconciliation.total_transactions}</div>
                </div>
              </div>

              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open(todayReconciliation.stock_photo_url, '_blank')}
                >
                  📸 View Stock Photo
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open(todayReconciliation.cash_photo_url, '_blank')}
                >
                  💰 View Cash Photo
                </Button>
              </div>

              {todayReconciliation.notes && (
                <div className="p-3 bg-gray-50 rounded">
                  <span className="text-sm text-gray-600">Your Notes:</span>
                  <p className="text-sm mt-1">{todayReconciliation.notes}</p>
                </div>
              )}

              {todayReconciliation.status === 'rejected' && (
                <div className="p-3 bg-red-50 border border-red-200 rounded">
                  <span className="text-sm text-red-700 font-medium">Rejection Reason:</span>
                  <p className="text-sm text-red-600 mt-1">
                    Contact your manager for details on why this reconciliation was rejected.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reconciliation History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>📋</span>
            <span>Reconciliation History</span>
          </CardTitle>
          <CardDescription>
            Your previous daily reconciliation submissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {reconciliations.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">📋</div>
              <p className="text-gray-600">No reconciliation history yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reconciliations
                .slice()
                .sort((a, b) => new Date(b.reconciliation_date).getTime() - new Date(a.reconciliation_date).getTime())
                .map((reconciliation: DailyReconciliation) => (
                  <Card key={reconciliation.id} className="hover:shadow-sm transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-3">
                          <div>
                            <div className="font-medium">
                              {reconciliation.reconciliation_date.toLocaleDateString()}
                            </div>
                            <div className="text-sm text-gray-600">
                              Sales: ${reconciliation.total_sales_amount.toFixed(2)} 
                              • {reconciliation.total_transactions} transactions
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge className={`${getStatusColor(reconciliation.status)} border-0 mb-1`}>
                            {reconciliation.status.charAt(0).toUpperCase() + reconciliation.status.slice(1)}
                          </Badge>
                          <div className="text-xs text-gray-500">
                            {reconciliation.created_at.toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
