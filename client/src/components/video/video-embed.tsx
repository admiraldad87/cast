import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, ExternalLink } from "lucide-react";
import { SiYoutube, SiTiktok } from "react-icons/si";

interface VideoEmbedProps {
  url: string;
  title: string;
  autoplay?: boolean;
  className?: string;
}

// Extract video ID from YouTube URL
function getYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// Extract TikTok video ID from URL
function getTikTokVideoId(url: string): string | null {
  const patterns = [
    /tiktok\.com\/@[^/]+\/video\/(\d+)/,
    /tiktok\.com\/v\/(\d+)/,
    /vm\.tiktok\.com\/([a-zA-Z0-9]+)/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export default function VideoEmbed({ url, title, autoplay = false, className }: VideoEmbedProps) {
  const [showEmbed, setShowEmbed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Detect if we're on mobile or in Replit app
  const isMobileDevice = typeof window !== 'undefined' && 
    (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || /Replit/i.test(navigator.userAgent));

  const isYouTube = url.includes("youtube.com") || url.includes("youtu.be");
  const isTikTok = url.includes("tiktok.com");
  
  const youtubeId = isYouTube ? getYouTubeVideoId(url) : null;
  const tiktokId = isTikTok ? getTikTokVideoId(url) : null;

  const handlePlay = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Check if we're on mobile and in an embedded browser
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const isReplit = /Replit/i.test(navigator.userAgent);
    
    if (isMobile || isReplit) {
      // On mobile or Replit app, open video in new tab
      window.open(url, '_blank');
    } else {
      // On desktop, use embedded player
      setIsLoading(true);
      setShowEmbed(true);
    }
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  if (!isYouTube && !isTikTok) {
    // For non-YouTube/TikTok videos, show external link button
    return (
      <div className={`aspect-video relative overflow-hidden bg-muted rounded-lg ${className}`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <Button
            variant="outline"
            size="sm"
            asChild
            className="bg-white/90 backdrop-blur-sm hover:bg-white"
          >
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              Watch Video
            </a>
          </Button>
        </div>
      </div>
    );
  }

  if (showEmbed) {
    return (
      <div className={`aspect-video relative overflow-hidden bg-muted rounded-lg ${className}`}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        )}
        
        {isYouTube && youtubeId && (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}${autoplay ? '?autoplay=1' : ''}`}
            title={title}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
            onLoad={handleIframeLoad}
          />
        )}
        
        {isTikTok && tiktokId && (
          <iframe
            src={`https://www.tiktok.com/embed/v2/${tiktokId}`}
            title={title}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
            onLoad={handleIframeLoad}
          />
        )}
      </div>
    );
  }

  return (
    <div 
      className={`aspect-video relative overflow-hidden bg-muted rounded-lg cursor-pointer ${className}`}
      onClick={handlePlay}
      onTouchEnd={handlePlay}
    >
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <div className="bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm rounded-lg px-6 py-3 inline-flex items-center">
            <Play className="h-8 w-8 mr-2 fill-current" />
            <span className="text-lg font-medium">Play Video</span>
          </div>
          
          <div className="mt-4 flex items-center justify-center">
            {isYouTube && <SiYoutube className="h-6 w-6 text-red-500" />}
            {isTikTok && <SiTiktok className="h-6 w-6 text-white" />}
          </div>
        </div>
      </div>
      
      {/* Overlay gradient for better contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none"></div>
    </div>
  );
}