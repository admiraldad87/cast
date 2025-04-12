import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { HomeIcon, RefreshCw } from "lucide-react";

export default function NotFound() {
  // State for rotation angles of the gears
  const [mainGearRotation, setMainGearRotation] = useState(0);
  const [smallGearRotation, setSmallGearRotation] = useState(0);
  
  // Fish animation states
  const [fishOffsets, setFishOffsets] = useState({
    techLead: 0,
    developer: 0,
    qa: 0,
    devops: 0
  });
  
  // Bubble positions for the fish animations
  const [bubbles, setBubbles] = useState<{id: number, x: number, y: number, size: number, speed: number}[]>([]);
  
  useEffect(() => {
    // Rotate gears continuously
    const gearInterval = setInterval(() => {
      setMainGearRotation(prev => (prev + 1) % 360);
      setSmallGearRotation(prev => (prev - 1.5) % 360); // Small gear rotates faster in opposite direction
    }, 50);
    
    // Generate initial bubbles
    const initialBubbles = Array.from({ length: 15 }, (_, i) => ({
      id: i,
      x: Math.random() * 100, // Random x position (%)
      y: Math.random() * 100, // Random y position (%)
      size: 5 + Math.random() * 20, // Random size
      speed: 0.2 + Math.random() * 0.5 // Random speed
    }));
    
    setBubbles(initialBubbles);
    
    // Animate bubbles
    const bubbleInterval = setInterval(() => {
      setBubbles(prevBubbles => 
        prevBubbles.map(bubble => ({
          ...bubble,
          y: bubble.y <= 0 ? 100 : bubble.y - bubble.speed // Reset to bottom when reaching top
        }))
      );
    }, 50);
    
    // Subtle fish swimming animation
    const fishInterval = setInterval(() => {
      setFishOffsets(prev => ({
        techLead: Math.sin(Date.now() / 1000) * 5,
        developer: Math.sin(Date.now() / 1200) * 3,
        qa: Math.sin(Date.now() / 800) * 4,
        devops: Math.sin(Date.now() / 1500) * 6
      }));
    }, 100);
    
    return () => {
      clearInterval(gearInterval);
      clearInterval(bubbleInterval);
      clearInterval(fishInterval);
    };
  }, []);
  
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-b from-blue-50 to-blue-100">
      {/* Bubbles */}
      {bubbles.map(bubble => (
        <div 
          key={bubble.id}
          className="absolute rounded-full bg-white/30"
          style={{
            left: `${bubble.x}%`,
            top: `${bubble.y}%`,
            width: `${bubble.size}px`,
            height: `${bubble.size}px`,
            opacity: 0.3 + Math.random() * 0.4
          }}
        />
      ))}
      
      {/* Background Gears */}
      <div className="absolute inset-0 flex items-center justify-center z-0">
        {/* Additional gears */}
        <svg 
          className="absolute h-[200px] w-[200px] translate-x-[350px] translate-y-[-120px] opacity-10" 
          style={{ transform: `rotate(${smallGearRotation * 1.2}deg) translate(350px, -120px)` }}
          viewBox="0 0 100 100"
        >
          <path 
            d="M50,20 L53,26 L61,24 L60,32 L68,34 L64,41 L70,46 L63,50 L65,58 L58,56 L56,64 L50,60 L44,66 L42,59 L35,61 L37,53 L30,50 L34,43 L28,37 L35,34 L33,26 L40,28 L42,20 L47,25 Z" 
            fill="#FB923C"
          />
          <circle cx="50" cy="50" r="8" fill="#FB923C" />
        </svg>
        
        {/* Main large gear */}
        <svg 
          className="absolute h-[500px] w-[500px] opacity-10" 
          style={{ transform: `rotate(${mainGearRotation}deg)` }}
          viewBox="0 0 100 100"
        >
          <path 
            d="M50,10 L53,18 L61,15 L60,23 L68,25 L64,32 L70,38 L63,42 L65,50 L58,50 L56,58 L50,55 L44,60 L42,53 L35,55 L37,47 L30,45 L34,38 L28,32 L35,28 L33,20 L40,22 L42,14 L47,18 Z" 
            fill="#D6814C"
          />
          <circle cx="50" cy="50" r="10" fill="#D6814C" />
        </svg>
        
        {/* Smaller gear */}
        <svg 
          className="absolute h-[300px] w-[300px] -translate-x-[250px] translate-y-[150px] opacity-10" 
          style={{ transform: `rotate(${smallGearRotation}deg) translate(-250px, 150px)` }}
          viewBox="0 0 100 100"
        >
          <path 
            d="M50,20 L53,26 L61,24 L60,32 L68,34 L64,41 L70,46 L63,50 L65,58 L58,56 L56,64 L50,60 L44,66 L42,59 L35,61 L37,53 L30,50 L34,43 L28,37 L35,34 L33,26 L40,28 L42,20 L47,25 Z" 
            fill="#78A35C"
          />
          <circle cx="50" cy="50" r="8" fill="#78A35C" />
        </svg>
        
        {/* Extra small gear in the corner */}
        <svg 
          className="absolute h-[150px] w-[150px] translate-x-[-300px] translate-y-[-200px] opacity-10" 
          style={{ transform: `rotate(${-mainGearRotation * 1.5}deg) translate(-300px, -200px)` }}
          viewBox="0 0 100 100"
        >
          <path 
            d="M50,25 L52,30 L58,28 L56,35 L62,36 L58,41 L62,46 L56,48 L58,55 L52,53 L50,60 L48,53 L42,55 L44,48 L38,46 L42,41 L38,36 L44,35 L42,28 L48,30 Z" 
            fill="#4F46E5"
          />
          <circle cx="50" cy="50" r="7" fill="#4F46E5" />
        </svg>
      </div>
      
      {/* Main Content - Goldfish Tech Team */}
      <div className="relative z-10 bg-white/90 backdrop-blur-sm rounded-xl shadow-xl mx-4 p-8 max-w-2xl text-center border border-orange-200">
        <h1 className="text-4xl font-bold text-orange-500 mb-4">Oops! Page Not Found</h1>
        
        <div className="flex justify-center mb-8">
          {/* Fish Characters */}
          <div className="relative h-[200px] flex items-center justify-center">
            {/* Tech Lead Fish */}
            <div 
              className="absolute transform -translate-x-[80px] transition-all duration-500 hover:translate-y-[-10px]"
              style={{ transform: `translateX(-80px) translateY(${fishOffsets.techLead}px)` }}
            >
              <svg width="100" height="70" viewBox="0 0 100 70">
                <path d="M80,35 C80,20 65,5 45,5 C25,5 5,20 5,35 C5,50 25,65 45,65 C65,65 80,50 80,35 Z" fill="#F6AD55" />
                <path d="M80,35 C75,40 85,45 95,35 C85,25 75,30 80,35 Z" fill="#F6AD55" />
                <ellipse cx="25" cy="30" rx="5" ry="5" fill="black" />
                <ellipse cx="27" cy="28" rx="2" ry="2" fill="white" />
                
                {/* Glasses for tech lead */}
                <path d="M20,28 C18,28 15,29 15,32 C15,35 18,36 20,36 C22,36 25,35 25,32 C25,29 22,28 20,28 Z" fill="none" stroke="black" strokeWidth="1" />
                <path d="M30,28 C28,28 25,29 25,32 C25,35 28,36 30,36 C32,36 35,35 35,32 C35,29 32,28 30,28 Z" fill="none" stroke="black" strokeWidth="1" />
                <line x1="25" y1="32" x2="25" y2="32" stroke="black" strokeWidth="1" />
                
                {/* Hard hat */}
                <path d="M25,20 C15,20 18,10 25,10 C32,10 35,20 25,20 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
              </svg>
            </div>
            
            {/* Developer Fish with keyboard */}
            <div 
              className="absolute transition-all duration-500 hover:translate-y-[10px]"
              style={{ transform: `translateX(20px) translateY(${20 + fishOffsets.developer}px)` }}
            >
              <svg width="90" height="60" viewBox="0 0 90 60">
                <path d="M70,30 C70,15 55,5 40,5 C25,5 5,15 5,30 C5,45 25,55 40,55 C55,55 70,45 70,30 Z" fill="#FB923C" />
                <path d="M70,30 C65,35 75,40 85,30 C75,20 65,25 70,30 Z" fill="#FB923C" />
                <ellipse cx="20" cy="25" rx="4" ry="4" fill="black" />
                <ellipse cx="22" cy="23" rx="1.5" ry="1.5" fill="white" />
                
                {/* Keyboard */}
                <rect x="35" y="35" width="20" height="10" fill="#E5E7EB" stroke="#374151" strokeWidth="1" rx="2" />
                <line x1="38" y1="38" x2="42" y2="38" stroke="#374151" strokeWidth="0.5" />
                <line x1="45" y1="38" x2="49" y2="38" stroke="#374151" strokeWidth="0.5" />
                <line x1="38" y1="42" x2="42" y2="42" stroke="#374151" strokeWidth="0.5" />
                <line x1="45" y1="42" x2="49" y2="42" stroke="#374151" strokeWidth="0.5" />
              </svg>
            </div>
            
            {/* QA Fish with magnifying glass */}
            <div 
              className="absolute transition-all duration-500 hover:translate-y-[-20px]"
              style={{ transform: `translateX(100px) translateY(${-10 + fishOffsets.qa}px)` }}
            >
              <svg width="80" height="50" viewBox="0 0 80 50">
                <path d="M60,25 C60,15 50,5 35,5 C20,5 5,15 5,25 C5,35 20,45 35,45 C50,45 60,35 60,25 Z" fill="#FDBA74" />
                <path d="M60,25 C56,28 65,35 75,25 C65,15 56,22 60,25 Z" fill="#FDBA74" />
                <ellipse cx="18" cy="20" rx="3" ry="3" fill="black" />
                <ellipse cx="19" cy="19" rx="1" ry="1" fill="white" />
                
                {/* Magnifying glass */}
                <circle cx="45" cy="15" r="8" fill="none" stroke="#374151" strokeWidth="1.5" />
                <line x1="51" y1="21" x2="58" y2="28" stroke="#374151" strokeWidth="2" />
              </svg>
            </div>
            
            {/* DevOps Fish with wrench */}
            <div 
              className="absolute transition-all duration-500 hover:translate-y-[-60px]"
              style={{ transform: `translateX(-20px) translateY(${-50 + fishOffsets.devops}px)` }}
            >
              <svg width="70" height="50" viewBox="0 0 70 50">
                <path d="M55,25 C55,15 45,5 32,5 C18,5 5,15 5,25 C5,35 18,45 32,45 C45,45 55,35 55,25 Z" fill="#F59E0B" />
                <path d="M55,25 C52,28 60,32 65,25 C60,18 52,22 55,25 Z" fill="#F59E0B" />
                <ellipse cx="15" cy="20" rx="3" ry="3" fill="black" />
                <ellipse cx="16" cy="19" rx="1" ry="1" fill="white" />
                
                {/* Hard hat */}
                <path d="M20,15 C15,15 17,8 20,8 C23,8 25,15 20,15 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="0.8" />
                
                {/* Wrench */}
                <path d="M35,25 C38,22 40,20 38,17 C36,14 32,15 30,20 C28,25 32,28 35,25 Z" fill="#6B7280" />
                <rect x="33" y="24" width="8" height="3" fill="#6B7280" transform="rotate(45, 36, 26)" />
              </svg>
            </div>
          </div>
        </div>
        
        <p className="text-lg text-gray-700 mb-4">
          Our fish tech team is hard at work trying to hook this page back up.
        </p>
        
        <p className="text-md text-gray-600 mb-8">
          The page you're looking for might have been moved, deleted, or may be temporarily unavailable. 
          Or maybe it's just swimming in a different part of the river!
        </p>
        
        <div className="flex justify-center gap-4">
          <Link href="/">
            <Button className="bg-orange-500 hover:bg-orange-600">
              <HomeIcon className="mr-2 h-4 w-4" />
              Go Home
            </Button>
          </Link>
          
          <Button 
            variant="outline" 
            className="border-orange-200 text-orange-500 hover:bg-orange-50"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
      
      <p className="text-gray-500 mt-8 text-sm relative z-10">
        Error 404 - Page Not Found
      </p>
    </div>
  );
}
