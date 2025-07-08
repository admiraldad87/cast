import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

interface CelebrationProps {
  show: boolean;
  onComplete?: () => void;
}

export function CelebrationAnimation({ show, onComplete }: CelebrationProps) {
  const [particles, setParticles] = useState<{ x: number; y: number; color: string }[]>([]);

  useEffect(() => {
    if (show) {
      // Generate particles when animation starts
      const newParticles = Array.from({ length: 20 }, () => ({
        x: (Math.random() - 0.5) * 100,
        y: (Math.random() - 0.5) * 100,
        color: ['#FFA500', '#FFD700', '#FF6B6B', '#4CAF50'][Math.floor(Math.random() * 4)]
      }));
      setParticles(newParticles);
    }
  }, [show]);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {show && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Celebratory text */}
          <motion.div
            initial={{ scale: 0, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0, y: -20 }}
            transition={{ duration: 0.5, type: "spring" }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-lg font-bold text-primary"
          >
            🎣 Following!
          </motion.div>
          
          {/* Confetti particles */}
          {particles.map((particle, i) => (
            <motion.div
              key={i}
              initial={{ 
                scale: 0,
                x: 0,
                y: 0,
                opacity: 1 
              }}
              animate={{ 
                scale: [1, 1.2, 0],
                x: particle.x,
                y: particle.y,
                opacity: [1, 1, 0]
              }}
              transition={{ 
                duration: 1,
                ease: "easeOut"
              }}
              className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
              style={{ backgroundColor: particle.color }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}
