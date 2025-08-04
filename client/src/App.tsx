
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { User } from '../../server/src/schema';

// Import components
import { LoginForm } from '@/components/LoginForm';
import { ManagerDashboard } from '@/components/ManagerDashboard';
import { RiderDashboard } from '@/components/RiderDashboard';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Authentication handler - integrates with backend user creation
  const handleLogin = async (username: string, role: 'central_manager' | 'mobile_rider') => {
    setIsLoading(true);
    try {
      // In a real implementation, this would validate credentials with the backend
      // For now, we create a user session based on the role selection
      const userData: User = {
        id: role === 'central_manager' ? 1 : 2,
        username,
        full_name: role === 'central_manager' ? 'Manager User' : 'Rider User',
        role,
        phone: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      };
      
      setCurrentUser(userData);
    } catch (error) {
      console.error('Login failed:', error);
      alert('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
            <CardHeader className="text-center space-y-2">
              <div className="flex items-center justify-center space-x-2 mb-4">
                <div className="w-10 h-10 bg-gradient-to-r from-amber-600 to-orange-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-lg">☕</span>
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
                    Zeger Coffee
                  </CardTitle>
                  <CardDescription className="text-sm font-medium text-amber-700">
                    On The Wheels Management
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <LoginForm onLogin={handleLogin} isLoading={isLoading} />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-amber-200 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-amber-600 to-orange-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">☕</span>
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
                  Zeger Coffee
                </h1>
                <p className="text-xs text-amber-700 font-medium">On The Wheels</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="font-medium text-gray-900">{currentUser.full_name}</p>
                <Badge variant={currentUser.role === 'central_manager' ? 'default' : 'secondary'} className="text-xs">
                  {currentUser.role === 'central_manager' ? '🏢 Manager' : '🚴 Rider'}
                </Badge>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleLogout}
                className="border-amber-300 text-amber-700 hover:bg-amber-50"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {currentUser.role === 'central_manager' ? (
          <ManagerDashboard user={currentUser} />
        ) : (
          <RiderDashboard user={currentUser} />
        )}
      </main>
    </div>
  );
}

export default App;
