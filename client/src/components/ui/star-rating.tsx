import React from 'react';
import { FiStar } from 'react-icons/fi';

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: number;
  color?: string;
  className?: string;
}

export function StarRating({
  rating,
  max = 5,
  size = 16,
  color = 'gold',
  className = ''
}: StarRatingProps) {
  // Ensure rating is between 0 and max
  const normalizedRating = Math.min(Math.max(0, rating), max);
  
  // Create an array of max length
  const stars = Array.from({ length: max }, (_, index) => {
    const filled = index + 1 <= normalizedRating;
    const half = !filled && index + 0.5 <= normalizedRating;
    
    return (
      <div key={index} className="relative">
        {/* Empty star background */}
        <FiStar 
          size={size} 
          className="text-muted-foreground"
          style={{ fill: 'none', stroke: 'currentColor' }}
        />
        
        {/* Filled or half-filled star */}
        {(filled || half) && (
          <div 
            className="absolute top-0 left-0 overflow-hidden"
            style={{ width: filled ? '100%' : '50%' }}
          >
            <FiStar 
              size={size} 
              className="text-primary"
              style={{ fill: color, stroke: 'currentColor' }}
            />
          </div>
        )}
      </div>
    );
  });
  
  return (
    <div className={`flex items-center ${className}`}>
      {stars}
    </div>
  );
}