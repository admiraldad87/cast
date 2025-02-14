import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Settings, Wrench, AlertCircle } from "lucide-react";

export default function MaintenancePage() {
  

  const { data: settings } = useQuery({
    queryKey: ["/api/admin/site-settings"],
    queryFn: async () => {
      const response = await fetch("/api/admin/site-settings");

      if (!response.ok) throw new Error("Failed to fetch site settings");
      return response.json();
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-2xl w-full space-y-8 text-center">
        {/* Animated logo and icons */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="relative"
        >
          <div className="flex justify-center mb-8">
            <img
              src="/assets/current-casts-logo.jpg"
              alt="Logo"
              className="h-24 w-auto rounded-full shadow-lg"
            />
          </div>

          {/* Animated maintenance icons */}
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="flex gap-4 text-primary/20"
            >
              <Settings size={40} />
              <Wrench size={40} />
              <AlertCircle size={40} />
            </motion.div>
          </div>
        </motion.div>

        {/* Main content */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="space-y-6 bg-card rounded-lg p-8 shadow-lg border"
        >
          <h1 className="text-4xl font-bold text-primary">Site Maintenance</h1>
          <p className="text-xl text-muted-foreground">
            {settings?.maintenanceMessage ||
              "We're currently performing some updates to make your experience even better. Please check back soon."}
          </p>

          {/* Status indicator */}
          <div className="flex items-center justify-center gap-2 text-yellow-500">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-3 h-3 rounded-full bg-current"
            />
            <span className="text-sm font-medium">Maintenance in Progress</span>
          </div>

          {/* Admin login button */}
          <div className="pt-6">
            <Button
              variant="outline"
              className="hover:bg-primary hover:text-primary-foreground transition-colors"
              onClick={() => (window.location.href = "/login")}
            >
              Administrator Login
            </Button>
          </div>
        </motion.div>

        {/* Estimated time */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-sm text-muted-foreground"
        >
          We appreciate your patience while we improve our services.
        </motion.p>
      </div>
    </div>
  );
}
