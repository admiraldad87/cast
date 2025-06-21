import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, MessageSquare } from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

interface ForumTopic {
  id: number;
  title: string;
  slug: string;
  viewCount: number;
  replyCount: number;
  createdAt: string;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  user: {
    id: number;
    username: string;
    avatarUrl: string;
  };
  activity: number;
}

export default function TrendingTopics() {
  const { data: trendingTopics, isLoading } = useQuery<ForumTopic[]>({
    queryKey: ["/api/forum/trending"],
  });

  if (isLoading) {
    return (
      <Card className="overflow-hidden border-primary/20">
        <CardHeader className="pb-3 bg-gradient-to-r from-primary/10 to-primary/5">
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5 text-primary" />
            Trending Topics
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="flex items-center justify-between p-3 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse"></div>
                <div>
                  <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
                  <div className="h-3 bg-gray-200 rounded w-20 mt-1 animate-pulse"></div>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-primary/20">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/10 to-primary/5">
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="h-5 w-5 text-primary" />
          Trending Topics
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-3">
        {trendingTopics?.map((topic, index) => (
          <Link key={topic.id} href={`/forum/topic/${topic.slug}`}>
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
                      {topic.category.name}
                    </Badge>
                    {topic.activity > 200 && (
                      <Badge variant="destructive" className="text-xs">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        Hot
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MessageSquare className="h-3 w-3" />
                <span>{topic.activity}</span>
              </div>
            </div>
          </Link>
        ))}
        
        {!trendingTopics?.length && (
          <div className="text-center py-4 text-muted-foreground">
            <p className="text-sm">No trending topics yet</p>
            <p className="text-xs mt-1">Be the first to start a discussion!</p>
          </div>
        )}
        
        <Link href="/forum">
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