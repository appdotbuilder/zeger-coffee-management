
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Product, Customer, CreateTransactionInput, StockAssignment } from '../../../../server/src/schema';

interface RiderPOSProps {
  sellerId: number;
}

interface CartItem {
  product: Product;
  quantity: number;
  availableStock: number;
}

export function RiderPOS({ sellerId }: RiderPOSProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stockAssignments, setStockAssignments] = useState<StockAssignment[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);
  const [loyaltyPointsToUse, setLoyaltyPointsToUse] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [productsResult, customersResult, stockResult] = await Promise.all([
        trpc.getProducts.query(),
        trpc.getCustomers.query(),
        trpc.getRiderStock.query({ riderId: sellerId })
      ]);
      setProducts(productsResult);
      setCustomers(customersResult);
      setStockAssignments(stockResult);
    } catch (error) {
      console.error('Failed to load POS data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getAvailableStock = (productId: number) => {
    const assignment = stockAssignments.find(a => a.product_id === productId);
    return assignment ? assignment.remaining_quantity : 0;
  };

  const addToCart = (product: Product) => {
    const availableStock = getAvailableStock(product.id);
    if (availableStock <= 0) {
      alert('No stock available for this product!');
      return;
    }

    setCart((prev: CartItem[]) => {
      const existingItem = prev.find(item => item.product.id === product.id);
      if (existingItem) {
        const newQuantity = existingItem.quantity + 1;
        if (newQuantity > availableStock) {
          alert(`Only ${availableStock} units available in stock!`);
          return prev;
        }
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: newQuantity }
            : item
        );
      }
      return [...prev, { product, quantity: 1, availableStock }];
    });
  };

  const updateCartQuantity = (productId: number, quantity: number) => {
    if (quantity === 0) {
      setCart((prev: CartItem[]) => prev.filter(item => item.product.id !== productId));
    } else {
      const availableStock = getAvailableStock(productId);
      if (quantity > availableStock) {
        alert(`Only ${availableStock} units available in stock!`);
        return;
      }
      setCart((prev: CartItem[]) => 
        prev.map(item =>
          item.product.id === productId
            ? { ...item, quantity }
            : item
        )
      );
    }
  };

  const calculateTotal = () => {
    return cart.reduce((total, item) => total + (item.product.price * item.quantity), 0);
  };

  const selectedCustomerData = customers.find(c => c.id === selectedCustomer);
  const maxLoyaltyPoints = selectedCustomerData ? Math.min(selectedCustomerData.loyalty_points, Math.floor(calculateTotal())) : 0;

  const processTransaction = async () => {
    if (cart.length === 0) return;

    // Validate stock availability
    for (const item of cart) {
      const availableStock = getAvailableStock(item.product.id);
      if (item.quantity > availableStock) {
        alert(`Not enough stock for ${item.product.name}. Available: ${availableStock}`);
        return;
      }
    }

    setIsProcessing(true);
    try {
      const transactionData: CreateTransactionInput = {
        customer_id: selectedCustomer,
        items: cart.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity
        })),
        loyalty_points_used: loyaltyPointsToUse
      };

      await trpc.createTransaction.mutate({
        sellerId,
        transaction: transactionData
      });

      // Reset form
      setCart([]);
      setSelectedCustomer(null);
      setLoyaltyPointsToUse(0);
      
      // Refresh data to update stock levels
      await loadData();
      
      alert('Sale completed successfully! ☕ Great job!');
    } catch (error) {
      console.error('Failed to process transaction:', error);
      alert('Failed to process sale. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const finalTotal = calculateTotal() - loyaltyPointsToUse;

  // Filter products that have available stock
  const availableProducts = products.filter(product => getAvailableStock(product.id) > 0);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <div className="text-2xl mb-4">⏳</div>
          <p>Loading mobile POS...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Products */}
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>☕</span>
              <span>Available Products</span>
            </CardTitle>
            <CardDescription>Products you can sell from your assigned stock</CardDescription>
          </CardHeader>
          <CardContent>
            {availableProducts.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-4">📦</div>
                <h3 className="text-lg font-medium mb-2">No Stock Available</h3>
                <p className="text-gray-600">
                  You don't have any products in stock. Please contact your manager for stock assignment.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {availableProducts.map((product: Product) => {
                  const availableStock = getAvailableStock(product.id);
                  return (
                    <Card key={product.id} className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold">{product.name}</h3>
                          <Badge variant="secondary">{product.category}</Badge>
                        </div>
                        {product.description && (
                          <p className="text-sm text-gray-600 mb-3">{product.description}</p>
                        )}
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-lg font-bold text-blue-600">
                            ${product.price.toFixed(2)}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            Stock: {availableStock}
                          </Badge>
                        </div>
                        <Button 
                          onClick={() => addToCart(product)}
                          size="sm"
                          className="w-full bg-blue-600 hover:bg-blue-700"
                          disabled={availableStock === 0}
                        >
                          Add to Cart +
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cart & Checkout */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>🛒</span>
              <span>Cart</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {cart.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-4">🛒</div>
                <p className="text-gray-600">Cart is empty</p>
              </div>
            ) : (
              <>
                {cart.map((item: CartItem) => (
                  <div key={item.product.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div className="flex-1">
                      <h4 className="font-medium">{item.product.name}</h4>
                      <p className="text-sm text-gray-600">${item.product.price.toFixed(2)} each</p>
                      <p className="text-xs text-blue-600">Available: {item.availableStock}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                      >
                        -
                      </Button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                ))}

                <Separator />

                {/* Customer Selection */}
                <div className="space-y-2">
                  <Label>Customer (Optional)</Label>
                  <Select value={selectedCustomer?.toString() || 'none'} onValueChange={(value: string) => setSelectedCustomer(value === 'none' ? null : parseInt(value))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No customer</SelectItem>
                      {customers.map((customer: Customer) => (
                        <SelectItem key={customer.id} value={customer.id.toString()}>
                          {customer.name} ({customer.loyalty_points} pts)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Loyalty Points */}
                {selectedCustomerData && (
                  <div className="space-y-2">
                    <Label>Use Loyalty Points</Label>
                    <Input
                      type="number"
                      min="0"
                      max={maxLoyaltyPoints}
                      value={loyaltyPointsToUse}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setLoyaltyPointsToUse(Math.min(parseInt(e.target.value) || 0, maxLoyaltyPoints))
                      }
                    />
                    <p className="text-xs text-gray-600">
                      Available: {selectedCustomerData.loyalty_points} points
                    </p>
                  </div>
                )}

                <Separator />

                {/* Totals */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>${calculateTotal().toFixed(2)}</span>
                  </div>
                  {loyaltyPointsToUse > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Loyalty Discount:</span>
                      <span>-${loyaltyPointsToUse.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <span>Total:</span>
                    <span>${finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                <Button 
                  onClick={processTransaction}
                  disabled={isProcessing || cart.length === 0}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {isProcessing ? 'Processing...' : `Complete Sale $${finalTotal.toFixed(2)}`}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
