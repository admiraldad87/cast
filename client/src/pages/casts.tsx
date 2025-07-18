import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Play, Calendar, User, Star } from "lucide-react";
import { Link } from "wouter";
import VideoEmbed from "@/components/video/video-embed";
import FollowCreatorButton from "@/components/creators/follow-creator-button";

interface Cast {
  id: number;
  title: string;
  description: string;
  thumbnail_url: string;
  url: string;
  creator_id: number;
  creator_channel_name: string;
  creator_avatar: string;
  category_name: string;
  views: number;
  likes: number;
  created_at: string;
}

export default function CastsPage() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: casts, isLoading } = useQuery<Cast[]>({
    queryKey: ["/api/casts", { sort: activeTab === "random" ? "random" : "recent", filter: activeTab }],
  });

  const filteredCasts = casts?.filter(cast =>
    cast.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cast.creator_channel_name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading fishing casts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-4">Fishing Casts</h1>
        <p className="text-lg text-muted-foreground mb-6">
          Discover amazing fishing videos, tutorials, and adventures from our community creators.
        </p>
        
        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search casts or creators..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="all">All Casts</TabsTrigger>
          <TabsTrigger value="recent">Recent</TabsTrigger>
          <TabsTrigger value="popular">Popular</TabsTrigger>
          <TabsTrigger value="random">Random</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {filteredCasts.length === 0 ? (
            <div className="text-center py-12">
              <Play className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No casts found</h3>
              <p className="text-muted-foreground">
                {searchTerm ? "Try adjusting your search terms" : "No fishing casts available at the moment"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCasts.map((cast) => (
                <Card key={cast.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative">
                    {cast.url ? (
                      <VideoEmbed
                        url={cast.url}
                        title={cast.title}
                        className="h-48 rounded-none"
                      />
                    ) : (
                      <img
                        src={cast.thumbnail_url || "/placeholder-video.jpg"}
                        alt={cast.title}
                        className="w-full h-48 object-cover"
                      />
                    )}
                  </div>
                  
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg line-clamp-2">
                      {cast.title}
                    </CardTitle>
                  </CardHeader>
                  
                  <CardContent className="pt-0">
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {cast.description}
                    </p>
                    
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <img
                          src={cast.creator_avatar || "/default-avatar.png"}
                          alt={cast.creator_channel_name}
                          className="w-6 h-6 rounded-full"
                        />
                        <Link href={`/creator/${cast.creator_id}`}>
                          <span className="text-sm font-medium hover:text-primary cursor-pointer">
                            {cast.creator_channel_name}
                          </span>
                        </Link>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {cast.category_name && (
                          <Badge variant="secondary" className="text-xs">
                            {cast.category_name}
                          </Badge>
                        )}
                        {cast.creator_id && (
                          <FollowCreatorButton
                            creatorId={cast.creator_id}
                            creatorName={cast.creator_channel_name}
                            size="sm"
                            variant="outline"
                          />
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <div className="flex items-center space-x-4">
                        <span className="flex items-center">
                          <Star className="h-3 w-3 mr-1" />
                          {cast.likes?.toLocaleString() || 0}
                        </span>
                        <span className="flex items-center">
                          <User className="h-3 w-3 mr-1" />
                          {cast.views?.toLocaleString() || 0} views
                        </span>
                      </div>
                      <span className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        {new Date(cast.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}