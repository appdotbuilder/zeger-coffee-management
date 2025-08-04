
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface LoginFormProps {
  onLogin: (username: string, role: 'central_manager' | 'mobile_rider') => Promise<void>;
  isLoading: boolean;
}

export function LoginForm({ onLogin, isLoading }: LoginFormProps) {
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<'central_manager' | 'mobile_rider' | ''>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !role) return;
    await onLogin(username, role);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="username" className="text-amber-800 font-medium">Username</Label>
        <Input
          id="username"
          type="text"
          placeholder="Enter your username"
          value={username}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUsername(e.target.value)}
          required
          className="border-amber-200 focus:border-amber-400 focus:ring-amber-400"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="role" className="text-amber-800 font-medium">Role</Label>
        <Select value={role} onValueChange={(value: 'central_manager' | 'mobile_rider') => setRole(value)}>
          <SelectTrigger className="border-amber-200 focus:border-amber-400 focus:ring-amber-400">
            <SelectValue placeholder="Select your role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="central_manager">🏢 Central Manager</SelectItem>
            <SelectItem value="mobile_rider">🚴 Mobile Rider</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button 
        type="submit" 
        className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-medium"
        disabled={isLoading || !username || !role}
      >
        {isLoading ? 'Signing in...' : 'Sign In ☕'}
      </Button>
    </form>
  );
}
