import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Coins } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface TutorialCompletionProps {
  show: boolean;
  onComplete?: () => void;
  rewardAmount?: number;
}

export function TutorialCompletionAnimation({ 
  show, 
  onComplete, 
  rewardAmount = 0 
}: TutorialCompletionProps) {
  const [particles, setParticles] = useState<{ x: number; y: number; color: string }[]>([]);
  const [flyingCoins, setFlyingCoins] = useState<{ x: number; y: number; delay: number }[]>([]);
  const [bassCoinsPosition, setBassCoinsPosition] = useState<{ x: number; y: number } | null>(null);

  // Get the current balance location
  useEffect(() => {
    if (show) {
      console.log("Tutorial completion animation showing");
      
      // Find the bass coins display in the header
      setTimeout(() => {
        const bassCoinsElement = document.querySelector("[data-bass-coins-display]");
        console.log("Looking for bass coins element:", bassCoinsElement);
        
        if (bassCoinsElement) {
          const rect = bassCoinsElement.getBoundingClientRect();
          console.log("Found bass coins position:", rect.left, rect.top);
          setBassCoinsPosition({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
          });
        } else {
          console.log("Bass coins display element not found in DOM");
        }
        
        // Generate celebration particles
        const newParticles = Array.from({ length: 30 }, () => ({
          x: (Math.random() - 0.5) * 200,
          y: (Math.random() - 0.5) * 200,
          color: ['#FFA500', '#FFD700', '#FF6B6B', '#4CAF50', '#3B82F6'][Math.floor(Math.random() * 5)]
        }));
        setParticles(newParticles);
      }, 100); // Small delay to ensure DOM is updated
    }
  }, [show]);
  
  // Generate flying coins (in a separate effect to ensure we have position)
  useEffect(() => {
    if (show && bassCoinsPosition && rewardAmount > 0) {
      console.log("Generating flying coins animation to", bassCoinsPosition);
      const numCoins = Math.min(10, Math.max(3, Math.floor(rewardAmount / 5)));
      const newCoins = Array.from({ length: numCoins }, (_, i) => ({
        x: (Math.random() - 0.5) * 100,
        y: (Math.random() - 0.5) * 100,
        delay: 0.5 + (i * 0.1)
      }));
      setFlyingCoins(newCoins);
    }
  }, [show, bassCoinsPosition, rewardAmount]);

  // Add animation auto-close timer
  useEffect(() => {
    if (show) {
      console.log("Setting auto-close timer for completion animation");
      // Auto-close after 5 seconds to ensure we don't get stuck
      const timer = setTimeout(() => {
        console.log("Auto-closing animation");
        if (onComplete) {
          onComplete();
        }
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);
  
  return (
    <AnimatePresence onExitComplete={() => {
      console.log("Animation exit complete, calling onComplete");
      if (onComplete) onComplete();
    }}>
      {show && (
        <div className="fixed inset-0 pointer-events-auto overflow-hidden z-50 flex items-center justify-center">
          {/* Dark overlay with click handler to dismiss */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 bg-black cursor-pointer"
            onClick={() => {
              console.log("Overlay clicked, closing animation");
              if (onComplete) onComplete();
            }}
          />
          
          {/* Celebration container */}
          <div className="relative z-10 max-w-md w-full mx-auto py-16">
            {/* Celebratory message */}
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 0.6, type: "spring" }}
              className="bg-card border border-border shadow-lg rounded-lg p-8 text-center relative overflow-hidden"
            >
              <motion.h2 
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.4 }}
                className="text-2xl font-bold text-primary mb-4"
              >
                Congratulations! 🎉
              </motion.h2>
              
              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                className="text-foreground mb-6"
              >
                You've completed the tutorial successfully!
              </motion.p>
              
              {rewardAmount > 0 && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.7, duration: 0.4 }}
                  className="flex items-center justify-center gap-2 text-xl font-bold text-amber-500 mb-2"
                >
                  <Coins className="h-6 w-6" />
                  <span>+{rewardAmount} Bass Coins</span>
                </motion.div>
              )}
            </motion.div>
            
            {/* Confetti particles */}
            {particles.map((particle, i) => (
              <motion.div
                key={`particle-${i}`}
                initial={{ 
                  scale: 0,
                  x: 0,
                  y: 0,
                  opacity: 1 
                }}
                animate={{ 
                  scale: [1, 1.5, 0],
                  x: particle.x,
                  y: particle.y,
                  opacity: [1, 1, 0]
                }}
                transition={{ 
                  duration: 1.2,
                  ease: "easeOut",
                  delay: Math.random() * 0.3
                }}
                className="absolute left-1/2 top-1/2 h-3 w-3 rounded-full"
                style={{ backgroundColor: particle.color }}
              />
            ))}
          </div>

          {/* Flying coins animation */}
          {bassCoinsPosition && flyingCoins.map((coin, i) => (
            <motion.div
              key={`coin-${i}`}
              initial={{
                opacity: 0,
                scale: 0,
                x: coin.x,
                y: coin.y,
              }}
              animate={{
                opacity: [0, 1, 1, 0],
                scale: [0, 1, 0.5, 0],
                x: [coin.x, coin.x, bassCoinsPosition.x - window.innerWidth/2, bassCoinsPosition.x - window.innerWidth/2],
                y: [coin.y, coin.y, bassCoinsPosition.y - window.innerHeight/2, bassCoinsPosition.y - window.innerHeight/2],
              }}
              transition={{
                duration: 1.7,
                delay: coin.delay,
                times: [0, 0.2, 0.6, 1],
                ease: "easeInOut"
              }}
              className="absolute left-1/2 top-1/2 text-amber-500 transform"
            >
              <Coins className="h-6 w-6" />
            </motion.div>
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}