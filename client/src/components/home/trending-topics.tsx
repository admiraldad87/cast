import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, MessageSquare, Heart, Fish } from "lucide-react";
import { Link } from "wouter";

interface TrendingTopic {
  id: string;
  title: string;
  category: string;
  engagementCount: number;
  trending: boolean;
}

const mockTrendingTopics: TrendingTopic[] = [
  {
    id: "1",
    title: "Bass fishing in cold weather",
    category: "Techniques",
    engagementCount: 1247,
    trending: true
  },
  {
    id: "2", 
    title: "Best lures for spring fishing",
    category: "Gear",
    engagementCount: 892,
    trending: true
  },
  {
    id: "3",
    title: "Creek water levels rising",
    category: "Conditions",
    engagementCount: 654,
    trending: false
  },
  {
    id: "4",
    title: "Tournament strategies",
    category: "Competition",
    engagementCount: 543,
    trending: true
  },
  {
    id: "5",
    title: "New fishing regulations",
    category: "News",
    engagementCount: 432,
    trending: false
  }
];

export default function TrendingTopics() {
  return (
    <Card className="overflow-hidden border-primary/20">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/10 to-primary/5">
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="h-5 w-5 text-primary" />
          Trending Topics
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-3">
        {mockTrendingTopics.map((topic, index) => (
          <Link key={topic.id} href="/discussions">
            <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                  {index + 1}
                </div>
                <div>
                  <h4 className="font-medium text-sm group-hover:text-primary transition-colors">
                    {topic.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="text-xs">
                      {topic.category}
                    </Badge>
                    {topic.trending && (
                      <Badge variant="destructive" className="text-xs">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        Hot
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground text-xs">
                <MessageSquare className="h-3 w-3" />
                {topic.engagementCount.toLocaleString()}
              </div>
            </div>
          </Link>
        ))}
        
        <Link href="/discussions">
          <div className="text-center pt-2">
            <span className="text-sm text-primary hover:underline cursor-pointer">
              View all discussions →
            </span>
          </div>
        </Link>
      </CardContent>
    </Card>
  );
}