import { useQuery } from "@tanstack/react-query";
import { Coins } from "lucide-react";
import { BassCoinsTooltip, BASS_COINS_TOOLTIPS } from "./bass-coins-tooltip";
import { useEffect, useState, useRef } from "react";
import { motion, useAnimationControls, AnimatePresence } from "framer-motion";

// Simple animated counter component
function AnimatedCounter({ value, duration = 0.5 }: { value: number, duration?: number }) {
  const controls = useAnimationControls();
  const [animatedValue, setAnimatedValue] = useState(value);
  const prevValueRef = useRef(value);
  
  useEffect(() => {
    if (value !== prevValueRef.current) {
      controls.start({
        scale: [1, 1.2, 1],
        color: ["#f59e0b", "#f59e0b", "currentColor"],
        transition: { duration: 0.5 }
      });
      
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
  }, [value, controls, duration]);
  
  return (
    <motion.span animate={controls}>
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

export function BassCoinsDisplay({ testTrigger = false }: { testTrigger?: boolean }) {
  const { data: balance, isLoading } = useQuery({
    queryKey: ["/api/user/bass-coins"],
    queryFn: async () => {
      const response = await fetch("/api/user/bass-coins");
      if (!response.ok) throw new Error("Failed to fetch Bass Coins balance");
      return response.json();
    },
  });
  
  const [prevBalance, setPrevBalance] = useState<number | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  
  // For testing: if testTrigger is true, manually trigger animation on click
  const triggerAnimation = () => {
    if (!balance) return;
    
    // Simulate balance increase for testing
    console.log("Triggering Bass Coins animation manually");
    setShowCelebration(true);
    
    // Hide celebration after animation finishes
    setTimeout(() => {
      setShowCelebration(false);
    }, 1000);
  };
  
  useEffect(() => {
    if (balance && prevBalance !== null) {
      if (balance.balance > prevBalance) {
        // Only show celebration if balance increased
        setShowCelebration(true);
        
        // Hide celebration after animation finishes
        const timer = setTimeout(() => {
          setShowCelebration(false);
        }, 1000);
        
        return () => clearTimeout(timer);
      }
    }
    
    if (balance) {
      setPrevBalance(balance.balance);
    }
  }, [balance, prevBalance]);

  if (isLoading) return null;
  
  const currentBalance = Number(balance?.balance ?? 0);

  return (
    <BassCoinsTooltip content={BASS_COINS_TOOLTIPS.general}>
      <div 
        data-bass-coins-display 
        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium hover:bg-accent/50 rounded-full transition-colors cursor-help relative"
        onClick={testTrigger ? triggerAnimation : undefined}
        style={testTrigger ? { cursor: 'pointer' } : undefined}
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