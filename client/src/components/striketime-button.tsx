import { Button } from '@/components/ui/button';
import { Target } from 'lucide-react';
import { useLocation } from 'wouter';

interface StrikeTimeButtonProps {
  creekId: number;
  creekName: string;
  className?: string;
}

export function StrikeTimeButton({ creekId, creekName, className }: StrikeTimeButtonProps) {
  const [, setLocation] = useLocation();

  const handleStrikeTimeClick = () => {
    // Store the current creek ID in local storage for quick access on StrikeTime page
    localStorage.setItem('strikeTimeCreekId', creekId.toString());
    localStorage.setItem('strikeTimeCreekName', creekName);
    setLocation('/striketime');
  };

  return (
    <Button
      onClick={handleStrikeTimeClick}
      variant="outline"
      size="sm"
      className={`flex items-center gap-2 hover:bg-blue-50 hover:border-blue-300 transition-colors ${className}`}
    >
      <Target className="h-4 w-4 text-blue-600" />
      <span className="font-medium">Strike Time</span>
    </Button>
  );
}

export default StrikeTimeButton;