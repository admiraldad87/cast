import { useQuery } from "@tanstack/react-query";
import { Coins } from "lucide-react";
import { BassCoinsTooltip, BASS_COINS_TOOLTIPS } from "./bass-coins-tooltip";
import { useEffect, useState, useRef } from "react";
import { motion, useAnimationControls, AnimatePresence } from "framer-motion";
import { useUser } from "@/hooks/use-user";

// Simple animated counter component
function AnimatedCounter({ value, duration = 0.5 }: { value: number, duration?: number }) {
  const [animatedValue, setAnimatedValue] = useState(value);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (value !== prevValueRef.current) {
      // Animate the count up (or down) from previous value to new value
      const start = prevValueRef.current;
      const end = value;
      const startTime = Date.now();

      const animateCount = () => {
        const now = Date.now();
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / (duration * 1000), 1);

        // Easing function for smoother animation
        const easeOutQuad = (t: number) => t * (2 - t);
        const easedProgress = easeOutQuad(progress);

        const current = start + (end - start) * easedProgress;
        setAnimatedValue(current);

        if (progress < 1) {
          requestAnimationFrame(animateCount);
        } else {
          setAnimatedValue(end);
        }
      };

      requestAnimationFrame(animateCount);
      prevValueRef.current = value;
    }
  }, [value, duration]);

  return (
    <motion.span
      animate={{
        scale: value !== prevValueRef.current ? [1, 1.2, 1] : 1,
      }}
      transition={{ duration: 0.5 }}
      className="text-amber-500 font-medium"
    >
      {animatedValue.toFixed(2)}
    </motion.span>
  );
}

// Celebration particles when balance changes
function CelebrationEffect() {
  const particles = Array.from({ length: 15 }, (_, i) => ({
    id: i,
    x: (Math.random() - 0.5) * 100,
    y: (Math.random() - 0.5) * 100,
    size: Math.random() * 8 + 2,
    color: ["#f59e0b", "#facc15", "#fbbf24", "#f59e0b"][Math.floor(Math.random() * 4)]
  }));

  return (
    <AnimatePresence>
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {particles.map((particle) => (
          <motion.div
            key={particle.id}
            initial={{ 
              opacity: 1,
              scale: 0,
              x: 0,
              y: 0
            }}
            animate={{ 
              opacity: [1, 0.8, 0],
              scale: [0, 1, 0.5],
              x: particle.x,
              y: particle.y
            }}
            exit={{ opacity: 0 }}
            transition={{ 
              duration: 0.8, 
              ease: "easeOut",
              delay: Math.random() * 0.2
            }}
            className="absolute top-1/2 left-1/2 rounded-full"
            style={{ 
              width: particle.size,
              height: particle.size,
              backgroundColor: particle.color
            }}
          />
        ))}
      </div>
    </AnimatePresence>
  );
}

interface BassCoinsDisplayProps {
  compact?: boolean;
  className?: string;
}

export function BassCoinsDisplay({ compact = false, className = '' }: BassCoinsDisplayProps) {
  const { isLoggedIn, user } = useUser();

  // Don't render for guests or in admin context
  const isAdminContext = window.location.pathname.startsWith('/admin');
  if (!isLoggedIn || isAdminContext || !user || user.id === -1) {
    return null;
  }

  interface BalanceResponse {
    balance: number;
  }

  const { data, isLoading } = useQuery<BalanceResponse>({
    queryKey: ["/api/users/me/balance"],
    refetchInterval: 5000, // Check every 5 seconds for balance changes
    enabled: isLoggedIn && user && user.id !== -1, // Only fetch when truly logged in (not guest)
  });

  const [prevBalance, setPrevBalance] = useState<number | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  // Extract the balance value safely
  const balanceValue = data?.balance ?? 0;

  useEffect(() => {
    if (data && prevBalance !== null) {
      if (data.balance > prevBalance) {
        // Only show celebration if balance increased
        setShowCelebration(true);

        // Hide celebration after animation finishes
        const timer = setTimeout(() => {
          setShowCelebration(false);
        }, 1000);

        return () => clearTimeout(timer);
      }
    }

    if (data) {
      setPrevBalance(data.balance);
    }
  }, [data, prevBalance]);

  if (isLoading) return null;

  const currentBalance = Number(balanceValue);

  // Compact version for mobile header
  if (compact) {
    return (
      <BassCoinsTooltip content={BASS_COINS_TOOLTIPS.general}>
        <div 
          data-bass-coins-display 
          className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full transition-colors cursor-help relative bg-amber-100/30 ${className}`}
        >
          <motion.div
            animate={{ 
              rotate: showCelebration ? [0, 15, -15, 0] : 0,
              scale: showCelebration ? [1, 1.3, 1] : 1
            }}
            transition={{ duration: 0.5 }}
          >
            <Coins className="h-3 w-3 text-amber-500" />
          </motion.div>

          <span className="text-amber-500 font-medium">
            {currentBalance.toFixed(0)}
          </span>

          {showCelebration && <CelebrationEffect />}
        </div>
      </BassCoinsTooltip>
    );
  }

  // Regular version
  return (
    <BassCoinsTooltip content={BASS_COINS_TOOLTIPS.general}>
      <div 
        data-bass-coins-display 
        className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium hover:bg-accent/50 rounded-full transition-colors cursor-help relative ${className}`}
      >
        <motion.div
          animate={{ 
            rotate: showCelebration ? [0, 15, -15, 0] : 0,
            scale: showCelebration ? [1, 1.3, 1] : 1
          }}
          transition={{ duration: 0.5 }}
        >
          <Coins className="h-4 w-4 text-amber-500" />
        </motion.div>

        <AnimatedCounter value={currentBalance} />

        {showCelebration && <CelebrationEffect />}
      </div>
    </BassCoinsTooltip>
  );
}