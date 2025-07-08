import { FC } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: number;
  color?: string;
  className?: string;
}

export const StarRating: FC<StarRatingProps> = ({
  rating,
  max = 5,
  size = 16,
  color = 'text-yellow-400',
  className = '',
}) => {
  // Round rating to nearest half
  const roundedRating = Math.round(rating * 2) / 2;
  
  return (
    <div className={`flex items-center ${className}`}>
      {[...Array(max)].map((_, i) => {
        const starValue = i + 1;
        const fillPercentage = Math.min(100, Math.max(0, (roundedRating - i) * 100));
        
        return (
          <div key={i} className="relative">
            <Star
              size={size}
              className="text-gray-300"
              strokeWidth={1.5}
            />
            <div
              className="absolute top-0 left-0 overflow-hidden"
              style={{ width: `${fillPercentage}%` }}
            >
              <Star
                size={size}
                className={color}
                strokeWidth={1.5}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};