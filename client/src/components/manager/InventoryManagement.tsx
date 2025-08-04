
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { Inventory, Product, UpdateInventoryInput } from '../../../../server/src/schema';

interface InventoryWithProduct extends Inventory {
  product?: Product;
}

export function InventoryManagement() {
  const [inventory, setInventory] = useState<InventoryWithProduct[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [updateForm, setUpdateForm] = useState<UpdateInventoryInput>({
    product_id: 0,
    quantity_change: 0
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [inventoryResult, productsResult] = await Promise.all([
        trpc.getInventory.query(),
        trpc.getProducts.query()
      ]);
      
      // Match products to inventory items
      const inventoryWithProducts = inventoryResult.map((item: Inventory) => ({
        ...item,
        product: productsResult.find((p: Product) => p.id === item.product_id)
      }));
      
      setInventory(inventoryWithProducts);
      setProducts(productsResult);
    } catch (error) {
      console.error('Failed to load inventory:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdateInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateForm.product_id || updateForm.quantity_change === 0) return;

    try {
      await trpc.updateInventory.mutate(updateForm);
      setUpdateForm({ product_id: 0, quantity_change: 0 });
      await loadData(); // Refresh data
      alert('Inventory updated successfully! 📦');
    } catch (error) {
      console.error('Failed to update inventory:', error);
      alert('Failed to update inventory. Please try again.');
    }
  };

  const getStockStatus = (centralStock: number, totalAssigned: number) => {
    const available = centralStock - totalAssigned;
    if (available <= 0) return { status: 'Out of Stock', color: 'bg-red-100 text-red-800' };
    if (available < 10) return { status: 'Low Stock', color: 'bg-yellow-100 text-yellow-800' };
    return { status: 'In Stock', color: 'bg-green-100 text-green-800' };
  };

  return (
    <div className="space-y-6">
      {/* Update Inventory Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>📦</span>
            <span>Update Inventory</span>
          </CardTitle>
          <CardDescription>
            Add or remove stock from central inventory
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdateInventory} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product">Product</Label>
                <select
                  id="product"
                  value={updateForm.product_id}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setUpdateForm((prev: UpdateInventoryInput) => ({ ...prev, product_id: parseInt(e.target.value) }))
                  }
                  className="w-full p-2 border border-gray-300 rounded-md focus:border-amber-400 focus:ring-amber-400"
                  required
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
                <Label htmlFor="quantity">Quantity Change</Label>
                <Input
                  id="quantity"
                  type="number"
                  placeholder="Enter +/- quantity"
                  value={updateForm.quantity_change || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setUpdateForm((prev: UpdateInventoryInput) => ({ ...prev, quantity_change: parseInt(e.target.value) || 0 }))
                  }
                  required
                />
                <p className="text-xs text-gray-600">Use positive numbers to add stock, negative to remove</p>
              </div>
              <div className="flex items-end">
                <Button 
                  type="submit" 
                  disabled={!updateForm.product_id || updateForm.quantity_change === 0}
                  className="w-full bg-amber-600 hover:bg-amber-700"
                >
                  Update Stock
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Current Inventory */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>📊</span>
            <span>Current Inventory</span>
          </CardTitle>
          <CardDescription>
            Overview of all product stock levels
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-2xl mb-4">⏳</div>
              <p>Loading inventory...</p>
            </div>
          ) : inventory.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">📦</div>
              <p className="text-gray-600">No inventory data available</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Product</th>
                    <th className="text-right p-3 font-medium">Central Stock</th>
                    <th className="text-right p-3 font-medium">Assigned</th>
                    <th className="text-right p-3 font-medium">Available</th>
                    <th className="text-right p-3 font-medium">Total Sold</th>
                    <th className="text-center p-3 font-medium">Status</th>
                    <th className="text-right p-3 font-medium">Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item: InventoryWithProduct) => {
                    const available = item.central_stock - item.total_assigned;
                    const stockStatus = getStockStatus(item.central_stock, item.total_assigned);
                    
                    return (
                      <tr key={item.id} className="border-b hover:bg-gray-50">
                        <td className="p-3">
                          <div>
                            <div className="font-medium">{item.product?.name || 'Unknown Product'}</div>
                            <div className="text-sm text-gray-600">{item.product?.category}</div>
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono">{item.central_stock}</td>
                        <td className="p-3 text-right font-mono">{item.total_assigned}</td>
                        <td className="p-3 text-right font-mono font-bold">{available}</td>
                        <td className="p-3 text-right font-mono">{item.total_sold}</td>
                        <td className="p-3 text-center">
                          <Badge className={`${stockStatus.color} border-0`}>
                            {stockStatus.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-right text-sm text-gray-600">
                          {item.updated_at.toLocaleDateString()}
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
    </div>
  );
}
