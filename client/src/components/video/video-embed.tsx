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
  // For TikTok, we need the full URL for embedding
  // The embed format is different than YouTube
  if (url.includes("tiktok.com")) {
    return url; // Return the full URL for TikTok
  }
  return null;
}

export default function VideoEmbed({ url, title, autoplay = false, className }: VideoEmbedProps) {
  const [showEmbed, setShowEmbed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isYouTube = url.includes("youtube.com") || url.includes("youtu.be");
  const isTikTok = url.includes("tiktok.com");
  
  const youtubeId = isYouTube ? getYouTubeVideoId(url) : null;
  const tiktokId = isTikTok ? getTikTokVideoId(url) : null;

  const handlePlay = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Always try to show embedded player first
    setIsLoading(true);
    setShowEmbed(true);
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
    // For mobile devices, always open in new tab for better compatibility
    const isMobile = typeof window !== 'undefined' && 
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    if (isMobile && url) {
      window.open(url, '_blank');
      setShowEmbed(false);
      setIsLoading(false);
      return null;
    }

    return (
      <div className={`aspect-video relative overflow-hidden bg-muted rounded-lg ${className}`}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        )}
        
        {isYouTube && youtubeId && (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&modestbranding=1&rel=0&playsinline=1${autoplay ? '&autoplay=1' : ''}`}
            title={title}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full"
            onLoad={handleIframeLoad}
            loading="lazy"
          />
        )}
        
        {isTikTok && (
          <div className="w-full h-full flex items-center justify-center bg-black">
            <Button
              variant="outline"
              size="lg"
              asChild
              className="bg-white/90 backdrop-blur-sm hover:bg-white"
            >
              <a href={url} target="_blank" rel="noopener noreferrer">
                <SiTiktok className="h-5 w-5 mr-2" />
                Watch on TikTok
              </a>
            </Button>
          </div>
        )}
        
        {/* Fallback button */}
        <div className="absolute bottom-2 right-2 z-20">
          <Button
            variant="outline"
            size="sm"
            asChild
            className="bg-white/90 backdrop-blur-sm hover:bg-white text-xs"
          >
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3 w-3 mr-1" />
              Open externally
            </a>
          </Button>
        </div>
      </div>
    );
  }

  // Show thumbnail with play button overlay
  const thumbnailUrl = isYouTube && youtubeId 
    ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`
    : null;

  return (
    <div 
      className={`aspect-video relative overflow-hidden bg-muted rounded-lg cursor-pointer ${className}`}
      onClick={handlePlay}
    >
      {/* Background thumbnail for YouTube videos */}
      {thumbnailUrl && (
        <img 
          src={thumbnailUrl} 
          alt={title}
          className="absolute inset-0 w-full h-full object-cover"
          loading="lazy"
          onError={(e) => {
            // Fallback to lower quality thumbnail if maxres fails
            e.currentTarget.src = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;
          }}
        />
      )}
      
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-black/70 hover:bg-black/80 text-white backdrop-blur-sm rounded-full p-4 inline-flex items-center justify-center transition-all hover:scale-110">
            <Play className="h-10 w-10 fill-current" />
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