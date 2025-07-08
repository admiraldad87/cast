import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Clock, Users, Trophy, Fish, Target } from "lucide-react";
import { Link } from "wouter";

interface FeaturedItem {
  id: string;
  type: 'tournament' | 'tutorial' | 'creator' | 'achievement';
  title: string;
  description: string;
  imageUrl: string;
  metadata: {
    participants?: number;
    duration?: string;
    prize?: string;
    difficulty?: string;
    completionRate?: number;
  };
}

const mockFeaturedContent: FeaturedItem[] = [
  {
    id: "1",
    type: "tournament",
    title: "Spring Bass Challenge 2025",
    description: "Join the biggest bass fishing tournament of the season with $10,000 in prizes",
    imageUrl: "/uploads/tournament-spring.jpg",
    metadata: {
      participants: 234,
      prize: "$10,000",
      duration: "3 days"
    }
  },
  {
    id: "2",
    type: "tutorial",
    title: "Master Creek Reading Techniques",
    description: "Learn advanced water reading skills from professional anglers",
    imageUrl: "/uploads/tutorial-creek.jpg",
    metadata: {
      difficulty: "Advanced",
      completionRate: 87,
      duration: "45 min"
    }
  },
  {
    id: "3",
    type: "creator",
    title: "Creator Spotlight: Mike Thompson",
    description: "Follow Ohio's top bass fishing expert and tournament champion",
    imageUrl: "/uploads/creator-mike.jpg",
    metadata: {
      participants: 1247
    }
  }
];

export default function FeaturedContent() {
  return (
    <Card className="overflow-hidden border-primary/20">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/10 to-primary/5">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Star className="h-5 w-5 text-primary" />
          Featured Content
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {mockFeaturedContent.map((item, index) => (
          <div key={item.id} className={`p-4 ${index !== mockFeaturedContent.length - 1 ? 'border-b' : ''}`}>
            <div className="flex gap-4">
              <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                {item.type === 'tournament' && <Trophy className="h-8 w-8 text-primary" />}
                {item.type === 'tutorial' && <Target className="h-8 w-8 text-primary" />}
                {item.type === 'creator' && <Users className="h-8 w-8 text-primary" />}
                {item.type === 'achievement' && <Star className="h-8 w-8 text-primary" />}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <Badge variant="secondary" className="text-xs mb-2 capitalize">
                      {item.type}
                    </Badge>
                    <h4 className="font-semibold text-sm leading-tight mb-1">
                      {item.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                      {item.description}
                    </p>
                    
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {item.metadata.participants && (
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {item.metadata.participants}
                        </span>
                      )}
                      {item.metadata.duration && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {item.metadata.duration}
                        </span>
                      )}
                      {item.metadata.prize && (
                        <span className="flex items-center gap-1">
                          <Trophy className="h-3 w-3" />
                          {item.metadata.prize}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <Link href={item.type === 'tournament' ? '/tournaments' : item.type === 'tutorial' ? '/tutorials' : '/creators'}>
                    <Button size="sm" variant="outline" className="ml-2">
                      View
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
        
        <div className="p-4 text-center border-t bg-muted/20">
          <Link href="/featured">
            <span className="text-sm text-primary hover:underline cursor-pointer">
              Browse all featured content →
            </span>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}