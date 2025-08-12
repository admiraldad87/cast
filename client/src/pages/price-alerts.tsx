import { Helmet } from 'react-helmet';
import { LurePriceAlerts } from '@/components/lure-price-alerts';
import { Bell } from 'lucide-react';

export function PriceAlertsPage() {
  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <Helmet>
        <title>Price Alerts - OurCasts Lure Tracker</title>
        <meta name="description" content="Manage your lure price alerts and get notified when prices hit your target." />
      </Helmet>

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-blue-600 text-white rounded-lg">
            <Bell className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Price Alerts</h1>
            <p className="text-muted-foreground">
              Track lure prices and get notified when they hit your target
            </p>
          </div>
        </div>
      </div>

      <LurePriceAlerts />
    </div>
  );
}