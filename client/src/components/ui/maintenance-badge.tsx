import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MaintenanceBadgeProps {
  className?: string;
  variant?: "warning" | "info" | "default";
  pulsing?: boolean;
}

export function MaintenanceBadge({ 
  className, 
  variant = "warning",
  pulsing = true 
}: MaintenanceBadgeProps) {
  const getVariantClasses = () => {
    switch (variant) {
      case "warning":
        return "bg-amber-100 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400";
      case "info":
        return "bg-blue-100 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400";
      default:
        return "bg-primary/10 text-primary/80";
    }
  };

  return (
    <div className={cn(
      "inline-flex items-center gap-2 py-1.5 px-3 rounded-full",
      getVariantClasses(),
      className
    )}>
      {pulsing && (
        <div className={cn(
          "w-2.5 h-2.5 rounded-full animate-pulse",
          variant === "warning" ? "bg-amber-500" : 
          variant === "info" ? "bg-blue-500" : 
          "bg-primary"
        )} />
      )}
      <span className="text-xs font-medium">
        Maintenance in Progress
      </span>
    </div>
  );
}