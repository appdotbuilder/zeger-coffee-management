
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { StockAssignment, Product, CreateStockAssignmentInput } from '../../../../server/src/schema';

interface StockAssignmentWithProduct extends StockAssignment {
  product?: Product;
}

interface AssignmentItem {
  product_id: number;
  quantity: number;
}

export function StockAssignments() {
  const [assignments, setAssignments] = useState<StockAssignmentWithProduct[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState<CreateStockAssignmentInput>({
    rider_id: 0,
    assignments: []
  });
  const [newAssignmentItem, setNewAssignmentItem] = useState<AssignmentItem>({
    product_id: 0,
    quantity: 0
  });

  const loadData = useCallback(async () => {
    try {
      const productsResult = await trpc.getProducts.query();
      setProducts(productsResult);
      
      // For now, we'll show empty assignments since we don't have a general "get all assignments" endpoint
      // In a real implementation, you'd have an endpoint to get all assignments
      setAssignments([]);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addAssignmentItem = () => {
    if (!newAssignmentItem.product_id || newAssignmentItem.quantity <= 0) return;
    
    setFormData((prev: CreateStockAssignmentInput) => ({
      ...prev,
      assignments: [...prev.assignments, { ...newAssignmentItem }]
    }));
    
    setNewAssignmentItem({ product_id: 0, quantity: 0 });
  };

  const removeAssignmentItem = (index: number) => {
    setFormData((prev: CreateStockAssignmentInput) => ({
      ...prev,
      assignments: prev.assignments.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.rider_id || formData.assignments.length === 0) return;

    setIsCreating(true);
    try {
      await trpc.createStockAssignment.mutate(formData);
      setFormData({
        rider_id: 0,
        assignments: []
      });
      alert('Stock assignment created successfully! 📋');
      await loadData();
    } catch (error) {
      console.error('Failed to create stock assignment:', error);
      alert('Failed to create stock assignment. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const getProductName = (productId: number) => {
    const product = products.find(p => p.id === productId);
    return product ? product.name : `Product #${productId}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'reconciled': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Create Assignment Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>📋</span>
            <span>Create Stock Assignment</span>
          </CardTitle>
          <CardDescription>
            Assign daily stock to mobile riders
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Rider Selection */}
            <div className="space-y-2">
              <Label htmlFor="rider">Rider ID *</Label>
              <Input
                id="rider"
                type="number"
                placeholder="Enter rider ID"
                value={formData.rider_id || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: CreateStockAssignmentInput) => ({ ...prev, rider_id: parseInt(e.target.value) || 0 }))
                }
                required
              />
              <p className="text-xs text-gray-600">In a real system, this would be a dropdown of available riders</p>
            </div>

            {/* Add Assignment Items */}
            <div className="border rounded-lg p-4 space-y-4">
              <h3 className="font-medium">Add Products to Assignment</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Product</Label>
                  <select
                    value={newAssignmentItem.product_id}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      setNewAssignmentItem((prev: AssignmentItem) => ({ ...prev, product_id: parseInt(e.target.value) }))
                    }
                    className="w-full p-2 border border-gray-300 rounded-md focus:border-amber-400 focus:ring-amber-400"
                  >
                    <option value={0}>Select a product</option>
                    {products.map((product: Product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} - {product.category}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="space-y-2">
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Quantity to assign"
                    value={newAssignmentItem.quantity || ''}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setNewAssignmentItem((prev: AssignmentItem) => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))
                    }
                  />
                </div>
                
                <div className="flex items-end">
                  <Button
                    type="button"
                    onClick={addAssignmentItem}
                    disabled={!newAssignmentItem.product_id || newAssignmentItem.quantity <= 0}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    Add Item
                  </Button>
                </div>
              </div>

              {/* Assignment Items List */}
              {formData.assignments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium">Assignment Items:</h4>
                  <div className="space-y-2">
                    {formData.assignments.map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                        <div>
                          <span className="font-medium">{getProductName(item.product_id)}</span>
                          <span className="ml-2 text-gray-600">× {item.quantity}</span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeAssignmentItem(index)}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Button 
              type="submit" 
              disabled={isCreating || !formData.rider_id || formData.assignments.length === 0}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {isCreating ? 'Creating Assignment...' : 'Create Stock Assignment 📋'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Recent Assignments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>📊</span>
            <span>Stock Assignment History</span>
          </CardTitle>
          <CardDescription>
            Recent stock assignments to mobile riders
          </CardDescription>
        </CardHeader>
        <CardContent>
          {assignments.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📋</div>
              <h3 className="text-lg font-medium mb-2">No Assignments Yet</h3>
              <p className="text-gray-600 mb-4">
                Stock assignments will appear here once you create them above.
              </p>
              <p className="text-sm text-amber-600">
                💡 Tip: Assign daily stock to riders to enable their mobile POS system.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Rider</th>
                    <th className="text-left p-3 font-medium">Product</th>
                    <th className="text-right p-3 font-medium">Assigned</th>
                    <th className="text-right p-3 font-medium">Remaining</th>
                    <th className="text-center p-3 font-medium">Status</th>
                    <th className="text-right p-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((assignment: StockAssignmentWithProduct) => (
                    <tr key={assignment.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-medium">Rider #{assignment.rider_id}</td>
                      <td className="p-3">{assignment.product?.name || `Product #${assignment.product_id}`}</td>
                      <td className="p-3 text-right font-mono">{assignment.assigned_quantity}</td>
                      <td className="p-3 text-right font-mono font-bold">{assignment.remaining_quantity}</td>
                      <td className="p-3 text-center">
                        <Badge className={`${getStatusColor(assignment.status)} border-0`}>
                          {assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
                        </Badge>
                      </td>
                      <td className="p-3 text-right text-sm text-gray-600">
                        {assignment.assignment_date.toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assignment Tips */}
      <Card className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>💡</span>
            <span>Stock Assignment Best Practices</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-blue-100">
            <div>
              <h4 className="font-medium mb-2">📅 Daily Planning</h4>
              <p className="text-sm">Assign stock each morning based on rider routes and expected demand.</p>
            </div>
            <div>
              <h4 className="font-medium mb-2">📊 Track Performance</h4>
              <p className="text-sm">Monitor sell-through rates to optimize future assignments.</p>
            </div>
            <div>
              <h4 className="font-medium mb-2">🔄 Flexibility</h4>
              <p className="text-sm">Allow for mid-day adjustments based on sales performance.</p>
            </div>
            <div>
              <h4 className="font-medium mb-2">✅ Reconciliation</h4>
              <p className="text-sm">Require end-of-day photo verification of remaining stock.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
