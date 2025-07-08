import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, Users, TrendingUp, Plus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface ForumCategory {
  id: number;
  name: string;
  description: string;
  slug: string;
  topicCount: number;
  postCount: number;
  lastTopic: string;
  lastTopicAt: Date;
}

interface TrendingTopic {
  id: number;
  title: string;
  slug: string;
  viewCount: number;
  replyCount: number;
  createdAt: Date;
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

export default function Forum() {
  const { data: categories, isLoading: categoriesLoading } = useQuery<ForumCategory[]>({
    queryKey: ["/api/forum/categories"],
  });

  const { data: trendingTopics, isLoading: trendingLoading } = useQuery<TrendingTopic[]>({
    queryKey: ["/api/forum/trending"],
  });

  if (categoriesLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <div className="h-8 bg-gray-200 rounded animate-pulse" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Community Forum</h1>
            <p className="text-muted-foreground mt-2">
              Connect with fellow anglers, share knowledge, and discuss fishing techniques
            </p>
          </div>
          <Button asChild>
            <Link href="/forum/new-topic">
              <Plus className="w-4 h-4 mr-2" />
              New Topic
            </Link>
          </Button>
        </div>

        {/* Trending Topics */}
        {!trendingLoading && trendingTopics && trendingTopics.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Trending This Week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {trendingTopics.map((topic) => (
                  <div key={topic.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex-1">
                      <Link href={`/forum/topic/${topic.id}`} className="font-medium hover:text-primary">
                        {topic.title}
                      </Link>
                      <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                        <Badge variant="secondary">{topic.category.name}</Badge>
                        <span>by {topic.user.username}</span>
                        <span>•</span>
                        <span>{formatDistanceToNow(new Date(topic.createdAt))} ago</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MessageSquare className="w-4 h-4" />
                        {topic.replyCount}
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {topic.viewCount}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Forum Categories */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Categories</h2>
          <div className="space-y-4">
            {categories?.map((category) => (
              <Card key={category.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <Link href={`/forum/category/${category.slug}`}>
                        <h3 className="text-lg font-semibold hover:text-primary transition-colors">
                          {category.name}
                        </h3>
                      </Link>
                      <p className="text-muted-foreground mt-1">
                        {category.description}
                      </p>
                      {category.lastTopic && (
                        <div className="mt-2 text-sm text-muted-foreground">
                          Latest: <span className="font-medium">{category.lastTopic}</span>
                          <span className="mx-2">•</span>
                          <span>{formatDistanceToNow(new Date(category.lastTopicAt))} ago</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-6 ml-6">
                      <div className="text-center">
                        <div className="text-lg font-semibold">{category.topicCount}</div>
                        <div className="text-sm text-muted-foreground">Topics</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold">{category.postCount}</div>
                        <div className="text-sm text-muted-foreground">Posts</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Empty State */}
        {categories && categories.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Categories Yet</h3>
              <p className="text-muted-foreground mb-4">
                Forum categories will appear here once they're created.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}