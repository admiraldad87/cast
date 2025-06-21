import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, Trophy, BookOpen, Fish } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface CommunityHighlight {
  id: number;
  title: string;
  description: string;
  highlightType: string;
  contentId: number;
  contentType: string;
  imageUrl: string;
  createdAt: Date;
  user: {
    id: number;
    username: string;
    avatarUrl: string;
  };
}

interface TrendingItem {
  id: number;
  title: string;
  type: string;
  activity: number;
  category: string;
}

export default function CommunityHighlights() {
  const { data: highlights } = useQuery<CommunityHighlight[]>({
    queryKey: ["/api/community/highlights"],
  });

  const { data: trending } = useQuery<TrendingItem[]>({
    queryKey: ["/api/community/trending"],
  });

  const getIcon = (type: string) => {
    switch (type) {
      case "forum_topic": return MessageSquare;
      case "tutorial": return BookOpen;
      case "catch": return Fish;
      case "achievement": return Trophy;
      default: return MessageSquare;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "forum_topic": return "bg-blue-100 text-blue-800";
      case "tutorial": return "bg-green-100 text-green-800";
      case "catch": return "bg-purple-100 text-purple-800";
      case "achievement": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getHighlightUrl = (highlight: CommunityHighlight) => {
    switch (highlight.contentType) {
      case "forum_topic": return `/forum/topic/${highlight.contentId}`;
      case "user_tutorial": return `/tutorials/${highlight.contentId}`;
      case "catch_submission": return `/catches/${highlight.contentId}`;
      default: return "/forum";
    }
  };

  const getTrendingUrl = (item: TrendingItem) => {
    switch (item.type) {
      case "forum_topic": return `/forum/topic/${item.id}`;
      case "tutorial": return `/tutorials/${item.id}`;
      case "catch": return `/catches/${item.id}`;
      default: return "/forum";
    }
  };

  return (
    <div className="space-y-6">
      {/* Community Highlights */}
      {highlights && highlights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Community Highlights</CardTitle>
            <CardDescription>
              Featured content from our fishing community
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {highlights.slice(0, 3).map((highlight) => (
                <Link key={highlight.id} href={getHighlightUrl(highlight)} className="block">
                  <div className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                    <div className="flex-shrink-0">
                      {highlight.imageUrl ? (
                        <img
                          src={highlight.imageUrl}
                          alt={highlight.title}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                          <Fish className="w-8 h-8 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm line-clamp-1">{highlight.title}</h4>
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                        {highlight.description}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Avatar className="w-5 h-5">
                          <AvatarImage src={highlight.user.avatarUrl} />
                          <AvatarFallback>{highlight.user.username[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-xs text-muted-foreground">
                          by {highlight.user.username}
                        </span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(highlight.createdAt))} ago
                        </span>
                      </div>
                    </div>
                    <Badge className={getTypeColor(highlight.highlightType)}>
                      {highlight.highlightType.replace('_', ' ')}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trending Now */}
      {trending && trending.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Trending Now</CardTitle>
            <CardDescription>
              Most active discussions and content this week
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {trending.slice(0, 5).map((item, index) => {
                const Icon = getIcon(item.type);
                return (
                  <Link key={item.id} href={getTrendingUrl(item)} className="block">
                    <div className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10">
                      <span className="text-sm font-bold text-primary">#{index + 1}</span>
                    </div>
                    <Icon className="w-4 h-4 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <h5 className="font-medium text-sm line-clamp-1">{item.title}</h5>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {item.category}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {item.activity} interactions
                        </span>
                      </div>
                    </div>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="mt-4 pt-4 border-t">
              <div className="flex gap-2">
                <Link href="/forum" className="text-sm text-primary hover:underline">
                  View Forum
                </Link>
                <span className="text-sm text-muted-foreground">•</span>
                <Link href="/tutorials" className="text-sm text-primary hover:underline">
                  Browse Tutorials
                </Link>
                <span className="text-sm text-muted-foreground">•</span>
                <Link href="/catches" className="text-sm text-primary hover:underline">
                  See Catches
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}