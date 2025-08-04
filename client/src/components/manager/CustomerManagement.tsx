
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { Customer, CreateCustomerInput } from '../../../../server/src/schema';

export function CustomerManagement() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState<CreateCustomerInput>({
    name: '',
    phone: '',
    email: null
  });

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getCustomers.query();
      setCustomers(result);
    } catch (error) {
      console.error('Failed to load customers:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const response = await trpc.createCustomer.mutate(formData);
      setCustomers((prev: Customer[]) => [...prev, response]);
      setFormData({
        name: '',
        phone: '',
        email: null
      });
      alert('Customer added successfully! 👥');
    } catch (error) {
      console.error('Failed to create customer:', error);
      alert('Failed to add customer. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const getLoyaltyTier = (points: number) => {
    if (points >= 100) return { tier: 'Gold', color: 'bg-yellow-100 text-yellow-800' };
    if (points >= 50) return { tier: 'Silver', color: 'bg-gray-100 text-gray-800' };
    if (points >= 10) return { tier: 'Bronze', color: 'bg-orange-100 text-orange-800' };
    return { tier: 'New', color: 'bg-blue-100 text-blue-800' };
  };

  return (
    <div className="space-y-6">
      {/* Add Customer Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>➕</span>
            <span>Add New Customer</span>
          </CardTitle>
          <CardDescription>
            Register a new customer for the loyalty program
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  placeholder="Customer's full name"
                  value={formData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CreateCustomerInput) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  placeholder="e.g., +1234567890"
                  value={formData.phone}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CreateCustomerInput) => ({ ...prev, phone: e.target.value }))
                  }
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Email (Optional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="customer@example.com"
                value={formData.email || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: CreateCustomerInput) => ({
                    ...prev,
                    email: e.target.value || null
                  }))
                }
              />
            </div>
            
            <Button 
              type="submit" 
              disabled={isCreating}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {isCreating ? 'Adding...' : 'Add Customer 👥'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Customer Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>👥</span>
              <span>Total</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{customers.length}</div>
            <p className="text-blue-100 text-sm">Registered customers</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>⭐</span>
              <span>Loyalty</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {customers.reduce((sum, customer) => sum + customer.loyalty_points, 0)}
            </div>
            <p className="text-green-100 text-sm">Total points issued</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>💰</span>
              <span>Revenue</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              ${customers.reduce((sum, customer) => sum + customer.total_purchases, 0).toFixed(0)}
            </div>
            <p className="text-purple-100 text-sm">Total customer value</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <span>📊</span>
              <span>Average</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              ${customers.length > 0 ? (customers.reduce((sum, customer) => sum + customer.total_purchases, 0) / customers.length).toFixed(0) : '0'}
            </div>
            <p className="text-orange-100 text-sm">Spend per customer</p>
          </CardContent>
        </Card>
      </div>

      {/* Customers List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>👥</span>
            <span>Customer Directory</span>
          </CardTitle>
          <CardDescription>
            Manage your customer base and loyalty program
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-2xl mb-4">⏳</div>
              <p>Loading customers...</p>
            </div>
          ) : customers.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">👥</div>
              <p className="text-gray-600 mb-4">No customers yet. Add your first customer above!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Customer</th>
                    <th className="text-left p-3 font-medium">Contact</th>
                    <th className="text-center p-3 font-medium">Loyalty Points</th>
                    <th className="text-center p-3 font-medium">Tier</th>
                    <th className="text-right p-3 font-medium">Total Purchases</th>
                    <th className="text-right p-3 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer: Customer) => {
                    const loyaltyTier = getLoyaltyTier(customer.loyalty_points);
                    return (
                      <tr key={customer.id} className="border-b hover:bg-gray-50">
                        <td className="p-3">
                          <div className="font-medium">{customer.name}</div>
                        </td>
                        <td className="p-3">
                          <div className="text-sm">
                            <div>{customer.phone}</div>
                            {customer.email && (
                              <div className="text-gray-600">{customer.email}</div>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <div className="font-bold text-amber-600">{customer.loyalty_points}</div>
                        </td>
                        <td className="p-3 text-center">
                          <Badge className={`${loyaltyTier.color} border-0`}>
                            {loyaltyTier.tier}
                          </Badge>
                        </td>
                        <td className="p-3 text-right font-mono">
                          ${customer.total_purchases.toFixed(2)}
                        </td>
                        <td className="p-3 text-right text-sm text-gray-600">
                          {customer.created_at.toLocaleDateString()}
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
