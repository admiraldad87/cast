import React from 'react';

interface StarRatingProps {
  rating: number;
  size?: 'sm' | 'md' | 'lg';
  maxStars?: number;
}

export function StarRating({ rating, size = 'sm', maxStars = 5 }: StarRatingProps) {
  // Calculate whole stars and partial stars
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;

  // Size classes
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-lg',
    lg: 'text-xl'
  };

  return (
    <div className={`flex items-center ${sizeClasses[size]}`}>
      {Array.from({ length: maxStars }).map((_, index) => (
        <span key={index} className="text-amber-500">
          {index < fullStars ? (
            // Full star
            '★'
          ) : index === fullStars && hasHalfStar ? (
            // Half star (using CSS to display half)
            <span className="relative">
              <span className="absolute inset-0 overflow-hidden w-[50%]">★</span>
              <span className="text-muted">☆</span>
            </span>
          ) : (
            // Empty star
            <span className="text-muted">☆</span>
          )}
        </span>
      ))}
    </div>
  );
}