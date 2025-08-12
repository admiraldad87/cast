import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Bell, BellOff, Plus, Trash2, DollarSign, TrendingUp, TrendingDown, Edit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface PriceAlert {
  id: number;
  lure_id: number;
  target_price: string;
  alert_type: 'above' | 'below';
  is_active: boolean;
  notification_sent: boolean;
  created_at: string;
  triggered_at?: string;
  lure_name: string;
  lure_brand: string;
  lure_image: string;
  current_min_price: string;
}

interface LurePriceAlertsProps {
  lureId?: number;
  lureName?: string;
  currentPrice?: number;
}

export function LurePriceAlerts({ lureId, lureName, currentPrice }: LurePriceAlertsProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newAlert, setNewAlert] = useState({
    targetPrice: '',
    alertType: 'below' as 'above' | 'below'
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user's price alerts
  const { data: alertsData, isLoading } = useQuery({
    queryKey: ['price-alerts'],
    queryFn: async () => {
      const response = await fetch('/api/lure-price-alerts', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch price alerts');
      return response.json();
    }
  });

  const alerts: PriceAlert[] = alertsData?.alerts || [];
  const currentLureAlert = lureId ? alerts.find(alert => alert.lure_id === lureId) : null;

  // Create price alert mutation
  const createAlertMutation = useMutation({
    mutationFn: async (alertData: { lureId: number; targetPrice: number; alertType: 'above' | 'below' }) => {
      return apiRequest('/api/lure-price-alerts', {
        method: 'POST',
        body: JSON.stringify({
          lure_id: alertData.lureId,
          target_price: alertData.targetPrice,
          alert_type: alertData.alertType
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price-alerts'] });
      setIsCreateDialogOpen(false);
      setNewAlert({ targetPrice: '', alertType: 'below' });
      toast({
        title: 'Price alert created',
        description: 'You will be notified when the price meets your criteria'
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create price alert',
        variant: 'destructive'
      });
    }
  });

  // Update price alert mutation
  const updateAlertMutation = useMutation({
    mutationFn: async (params: { alertId: number; updates: Partial<PriceAlert> }) => {
      return apiRequest(`/api/lure-price-alerts/${params.alertId}`, {
        method: 'PUT',
        body: JSON.stringify(params.updates)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price-alerts'] });
      toast({
        title: 'Price alert updated',
        description: 'Your alert settings have been saved'
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update price alert',
        variant: 'destructive'
      });
    }
  });

  // Delete price alert mutation
  const deleteAlertMutation = useMutation({
    mutationFn: async (alertId: number) => {
      return apiRequest(`/api/lure-price-alerts/${alertId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price-alerts'] });
      toast({
        title: 'Price alert deleted',
        description: 'Alert has been removed'
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete price alert',
        variant: 'destructive'
      });
    }
  });

  const handleCreateAlert = () => {
    if (!lureId || !newAlert.targetPrice) return;
    
    createAlertMutation.mutate({
      lureId,
      targetPrice: parseFloat(newAlert.targetPrice),
      alertType: newAlert.alertType
    });
  };

  const toggleAlert = (alert: PriceAlert) => {
    updateAlertMutation.mutate({
      alertId: alert.id,
      updates: { is_active: !alert.is_active }
    });
  };

  const deleteAlert = (alertId: number) => {
    deleteAlertMutation.mutate(alertId);
  };

  // Quick create alert for specific lure
  if (lureId && lureName) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Price Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          {currentLureAlert ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${currentLureAlert.alert_type === 'below' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {currentLureAlert.alert_type === 'below' ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="font-medium">
                      Alert when price goes {currentLureAlert.alert_type} ${currentLureAlert.target_price}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Current lowest: ${currentLureAlert.current_min_price}
                    </p>
                  </div>
                  <Badge variant={currentLureAlert.is_active ? "default" : "secondary"}>
                    {currentLureAlert.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Switch 
                    checked={currentLureAlert.is_active}
                    onCheckedChange={() => toggleAlert(currentLureAlert)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deleteAlert(currentLureAlert.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Get notified when this lure hits your target price
              </p>
              
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Price Alert
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Price Alert for {lureName}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="alert-type">Alert Type</Label>
                      <Select value={newAlert.alertType} onValueChange={(value: 'above' | 'below') => setNewAlert(prev => ({ ...prev, alertType: value }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="below">
                            <div className="flex items-center gap-2">
                              <TrendingDown className="h-4 w-4 text-green-600" />
                              Alert when price drops below
                            </div>
                          </SelectItem>
                          <SelectItem value="above">
                            <div className="flex items-center gap-2">
                              <TrendingUp className="h-4 w-4 text-red-600" />
                              Alert when price rises above
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label htmlFor="target-price">Target Price</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="target-price"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={newAlert.targetPrice}
                          onChange={(e) => setNewAlert(prev => ({ ...prev, targetPrice: e.target.value }))}
                          className="pl-10"
                        />
                      </div>
                      {currentPrice && (
                        <p className="text-sm text-muted-foreground mt-1">
                          Current lowest price: ${currentPrice.toFixed(2)}
                        </p>
                      )}
                    </div>
                    
                    <Button 
                      onClick={handleCreateAlert} 
                      disabled={!newAlert.targetPrice || createAlertMutation.isPending}
                      className="w-full"
                    >
                      {createAlertMutation.isPending ? 'Creating...' : 'Create Alert'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // Full price alerts dashboard
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Price Alerts</h2>
        <Badge variant="secondary">
          {alerts.filter(a => a.is_active).length} Active
        </Badge>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <BellOff className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Price Alerts</h3>
            <p className="text-muted-foreground mb-4">
              Create price alerts to get notified when lures hit your target prices
            </p>
            <Button asChild>
              <a href="/lures">Browse Lures</a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {alerts.map((alert) => (
            <Card key={alert.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <img 
                    src={alert.lure_image || '/api/placeholder/lure'} 
                    alt={alert.lure_name}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  
                  <div className="flex-1">
                    <h3 className="font-medium">{alert.lure_name}</h3>
                    <p className="text-sm text-muted-foreground">{alert.lure_brand}</p>
                    
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex items-center gap-1">
                        {alert.alert_type === 'below' ? (
                          <TrendingDown className="h-4 w-4 text-green-600" />
                        ) : (
                          <TrendingUp className="h-4 w-4 text-red-600" />
                        )}
                        <span className="text-sm">
                          {alert.alert_type === 'below' ? 'Below' : 'Above'} ${alert.target_price}
                        </span>
                      </div>
                      
                      <div className="text-sm text-muted-foreground">
                        Current: ${alert.current_min_price}
                      </div>
                      
                      <Badge variant={alert.is_active ? "default" : "secondary"}>
                        {alert.is_active ? "Active" : "Inactive"}
                      </Badge>
                      
                      {alert.triggered_at && (
                        <Badge variant="destructive">
                          Triggered
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Switch 
                      checked={alert.is_active}
                      onCheckedChange={() => toggleAlert(alert)}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deleteAlert(alert.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}