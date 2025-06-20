import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, MessageSquare, Trophy, Zap, Fish, Award } from "lucide-react";
import { Link } from "wouter";

interface CommunityHighlight {
  id: string;
  type: 'achievement' | 'discussion' | 'catch' | 'milestone';
  user: {
    id: string;
    username: string;
    avatarUrl?: string;
  };
  title: string;
  description: string;
  timestamp: string;
  metrics: {
    likes?: number;
    comments?: number;
    weight?: string;
    bassCoins?: number;
  };
}

const mockHighlights: CommunityHighlight[] = [
  {
    id: "1",
    type: "catch",
    user: {
      id: "user1",
      username: "BassMaster2024",
      avatarUrl: "/uploads/user1.jpg"
    },
    title: "8.5 lb Largemouth Bass!",
    description: "Caught this beauty at Paint Creek using a spinnerbait. Perfect conditions this morning!",
    timestamp: "2 hours ago",
    metrics: {
      likes: 47,
      comments: 12,
      weight: "8.5 lbs",
      bassCoins: 250
    }
  },
  {
    id: "2",
    type: "achievement",
    user: {
      id: "user2",
      username: "CreekExplorer",
      avatarUrl: "/uploads/user2.jpg"
    },
    title: "Tournament Champion!",
    description: "Won the Spring Bass Challenge with a 5-fish limit weighing 28.7 lbs",
    timestamp: "5 hours ago",
    metrics: {
      likes: 89,
      comments: 23,
      bassCoins: 1000
    }
  },
  {
    id: "3",
    type: "milestone",
    user: {
      id: "user3",
      username: "FishingPro",
      avatarUrl: "/uploads/user3.jpg"
    },
    title: "10,000 Bass Coins Earned!",
    description: "Reached a major milestone through consistent tournament participation and community engagement",
    timestamp: "1 day ago",
    metrics: {
      likes: 34,
      comments: 8,
      bassCoins: 10000
    }
  },
  {
    id: "4",
    type: "discussion",
    user: {
      id: "user4",
      username: "TechniqueGuru",
      avatarUrl: "/uploads/user4.jpg"
    },
    title: "New Technique Discussion",
    description: "Started a conversation about finesse fishing in muddy water conditions",
    timestamp: "2 days ago",
    metrics: {
      likes: 67,
      comments: 45
    }
  }
];

export default function CommunityHighlights() {
  const getIcon = (type: string) => {
    switch (type) {
      case 'catch': return <Fish className="h-4 w-4" />;
      case 'achievement': return <Trophy className="h-4 w-4" />;
      case 'milestone': return <Award className="h-4 w-4" />;
      case 'discussion': return <MessageSquare className="h-4 w-4" />;
      default: return <Zap className="h-4 w-4" />;
    }
  };

  const getBadgeVariant = (type: string) => {
    switch (type) {
      case 'catch': return 'default';
      case 'achievement': return 'destructive';
      case 'milestone': return 'secondary';
      case 'discussion': return 'outline';
      default: return 'default';
    }
  };

  return (
    <Card className="overflow-hidden border-primary/20">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/10 to-primary/5">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Zap className="h-5 w-5 text-primary" />
          Community Highlights
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {mockHighlights.map((highlight, index) => (
          <div key={highlight.id} className={`p-4 ${index !== mockHighlights.length - 1 ? 'border-b' : ''}`}>
            <div className="flex gap-3">
              <Avatar className="w-10 h-10 flex-shrink-0">
                <AvatarImage src={highlight.user.avatarUrl} />
                <AvatarFallback>
                  {highlight.user.username.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge 
                        variant={getBadgeVariant(highlight.type)} 
                        className="text-xs flex items-center gap-1"
                      >
                        {getIcon(highlight.type)}
                        {highlight.type}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {highlight.timestamp}
                      </span>
                    </div>
                    
                    <Link href={`/users/${highlight.user.id}`}>
                      <span className="font-medium text-sm hover:text-primary cursor-pointer">
                        @{highlight.user.username}
                      </span>
                    </Link>
                    
                    <h4 className="font-semibold text-sm mt-1 mb-1">
                      {highlight.title}
                    </h4>
                    
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                      {highlight.description}
                    </p>
                    
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      {highlight.metrics.likes && (
                        <span className="flex items-center gap-1">
                          <Heart className="h-3 w-3" />
                          {highlight.metrics.likes}
                        </span>
                      )}
                      {highlight.metrics.comments && (
                        <span className="flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          {highlight.metrics.comments}
                        </span>
                      )}
                      {highlight.metrics.weight && (
                        <span className="flex items-center gap-1">
                          <Fish className="h-3 w-3" />
                          {highlight.metrics.weight}
                        </span>
                      )}
                      {highlight.metrics.bassCoins && (
                        <span className="flex items-center gap-1 text-primary">
                          <Trophy className="h-3 w-3" />
                          {highlight.metrics.bassCoins.toLocaleString()} BC
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
        
        <div className="p-4 text-center border-t bg-muted/20">
          <Link href="/community">
            <span className="text-sm text-primary hover:underline cursor-pointer">
              View all community activity →
            </span>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}