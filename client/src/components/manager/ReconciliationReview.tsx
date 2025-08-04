
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { trpc } from '@/utils/trpc';
import type { DailyReconciliation, ApproveReconciliationInput } from '../../../../server/src/schema';

export function ReconciliationReview() {
  const [reconciliations, setReconciliations] = useState<DailyReconciliation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const loadReconciliations = useCallback(async () => {
    setIsLoading(true);
    try {
      // Load all reconciliations for manager review
      const result = await trpc.getReconciliations.query();
      setReconciliations(result);
    } catch (error) {
      console.error('Failed to load reconciliations:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReconciliations();
  }, [loadReconciliations]);

  const handleApproval = async (reconciliationId: number, approved: boolean) => {
    setIsProcessing(true);
    try {
      const approvalData: ApproveReconciliationInput = {
        reconciliation_id: reconciliationId,
        approved,
        notes: approvalNotes || null
      };

      await trpc.approveReconciliation.mutate({
        managerId: 1, // In real app, this would be the current manager's ID
        approval: approvalData
      });

      // Update local state
      setReconciliations((prev: DailyReconciliation[]) =>
        prev.map(rec =>
          rec.id === reconciliationId
            ? { ...rec, status: approved ? 'approved' : 'rejected' as const }
            : rec
        )
      );

      setApprovalNotes('');
      
      alert(`Reconciliation ${approved ? 'approved' : 'rejected'} successfully! ✅`);
    } catch (error) {
      console.error('Failed to process approval:', error);
      alert('Failed to process approval. Please try again.');
    } finally {
      setIsProcessing(false);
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

  const pendingCount = reconciliations.filter(r => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>⏳</span>
              <span>Pending</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{pendingCount}</div>
            <p className="text-yellow-100 text-sm">Awaiting review</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>✅</span>
              <span>Approved</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {reconciliations.filter(r => r.status === 'approved').length}
            </div>
            <p className="text-green-100 text-sm">Successfully reviewed</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>❌</span>
              <span>Rejected</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {reconciliations.filter(r => r.status === 'rejected').length}
            </div>
            <p className="text-red-100 text-sm">Require follow-up</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📊</span>
              <span>Total</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{reconciliations.length}</div>
            <p className="text-blue-100 text-sm">All reconciliations</p>
          </CardContent>
        </Card>
      </div>

      {/* Reconciliations List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>✅</span>
            <span>Daily Reconciliation Review</span>
          </CardTitle>
          <CardDescription>
            Review and approve rider end-of-day reconciliations with photo verification
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-2xl mb-4">⏳</div>
              <p>Loading reconciliations...</p>
            </div>
          ) : reconciliations.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">✅</div>
              <h3 className="text-lg font-medium mb-2">No Reconciliations Yet</h3>
              <p className="text-gray-600 mb-4">
                Rider reconciliation reports will appear here at the end of each day.
              </p>
              <p className="text-sm text-amber-600">
                💡 Reconciliations include sales summary, remaining stock photos, and cash deposit photos for fraud prevention.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reconciliations.map((reconciliation: DailyReconciliation) => (
                <Card key={reconciliation.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      {/* Basic Info */}
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold">
                            Rider #{reconciliation.rider_id}
                          </h3>
                          <Badge className={`${getStatusColor(reconciliation.status)} border-0`}>
                            {reconciliation.status.charAt(0).toUpperCase() + reconciliation.status.slice(1)}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Date:</span>
                            <div className="font-medium">{reconciliation.reconciliation_date.toLocaleDateString()}</div>
                          </div>
                          <div>
                            <span className="text-gray-600">Sales Amount:</span>
                            <div className="font-bold text-green-600">${reconciliation.total_sales_amount.toFixed(2)}</div>
                          </div>
                          <div>
                            <span className="text-gray-600">Transactions:</span>
                            <div className="font-medium">{reconciliation.total_transactions}</div>
                          </div>
                          <div>
                            <span className="text-gray-600">Submitted:</span>
                            <div className="font-medium">{reconciliation.created_at.toLocaleDateString()}</div>
                          </div>
                        </div>

                        {reconciliation.notes && (
                          <div className="mt-3 p-3 bg-gray-50 rounded">
                            <span className="text-sm text-gray-600">Notes:</span>
                            <p className="text-sm mt-1">{reconciliation.notes}</p>
                          </div>
                        )}
                      </div>

                      {/* Photo Links */}
                      <div className="flex flex-col space-y-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => window.open(reconciliation.stock_photo_url, '_blank')}
                        >
                          📸 View Stock Photo
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => window.open(reconciliation.cash_photo_url, '_blank')}
                        >
                          💰 View Cash Photo
                        </Button>
                      </div>

                      {/* Action Buttons */}
                      {reconciliation.status === 'pending' && (
                        <div className="flex flex-col space-y-2">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button className="bg-green-600 hover:bg-green-700">
                                ✅ Approve
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Approve Reconciliation</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to approve this reconciliation from Rider #{reconciliation.rider_id}?
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <div className="space-y-2">
                                <Label htmlFor="approval-notes">Notes (Optional)</Label>
                                <Textarea
                                  id="approval-notes"
                                  placeholder="Add any notes about this approval..."
                                  value={approvalNotes}
                                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setApprovalNotes(e.target.value)}
                                />
                              </div>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleApproval(reconciliation.id, true)}
                                  disabled={isProcessing}
                                >
                                  {isProcessing ? 'Processing...' : 'Approve'}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive">
                                ❌ Reject
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Reject Reconciliation</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to reject this reconciliation? Please provide a reason.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <div className="space-y-2">
                                <Label htmlFor="rejection-notes">Reason for Rejection *</Label>
                                <Textarea
                                  id="rejection-notes"
                                  placeholder="Explain why this reconciliation is being rejected..."
                                  value={approvalNotes}
                                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setApprovalNotes(e.target.value)}
                                  required
                                />
                              </div>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleApproval(reconciliation.id, false)}
                                  disabled={isProcessing || !approvalNotes.trim()}
                                >
                                  {isProcessing ? 'Processing...' : 'Reject'}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      )}

                      {/* Approval Info */}
                      {reconciliation.status !== 'pending' && (
                        <div className="text-sm text-gray-600">
                          <div>Approved by: Manager #{reconciliation.approved_by}</div>
                          {reconciliation.approved_at && (
                            <div>Date: {reconciliation.approved_at.toLocaleDateString()}</div>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fraud Prevention Info */}
      <Card className="bg-gradient-to-r from-red-500 to-pink-500 text-white">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>🔒</span>
            <span>Fraud Prevention Protocol</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-red-100">
            <div>
              <h4 className="font-medium mb-2">📸 Photo Verification</h4>
              <p className="text-sm">Riders must upload photos of remaining stock and cash deposits for verification.</p>
            </div>
            <div>
              <h4 className="font-medium mb-2">🔍 Manual Review</h4>
              <p className="text-sm">Every reconciliation requires manager approval to prevent manipulation.</p>
            </div>
            <div>
              <h4 className="font-medium mb-2">💰 Cash Tracking</h4>
              <p className="text-sm">Photo evidence of cash deposits ensures accurate financial reconciliation.</p>
            </div>
            <div>
              <h4 className="font-medium mb-2">📊 Audit Trail</h4>
              <p className="text-sm">All approvals and rejections are logged with timestamps and notes.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
