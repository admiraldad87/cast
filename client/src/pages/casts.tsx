import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Play, Calendar, User, Star, Fish, Activity, Video, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import VideoEmbed from "@/components/video/video-embed";
import FollowCreatorButton from "@/components/creators/follow-creator-button";
import { motion } from "framer-motion";
import CastCard from "@/components/casts/cast-card";
import { useUser } from "@/hooks/use-user";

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
  
  const { user, isLoggedIn } = useUser();
  const userId = isLoggedIn && user?.id ? user.id : null;

  const { data: casts, isLoading } = useQuery<Cast[]>({
    queryKey: ["/api/casts", { sort: activeTab === "random" ? "random" : "recent", filter: activeTab }],
  });

  // Get cast statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/stats/overview'],
    enabled: true,
  });

  const filteredCasts = casts?.filter(cast =>
    cast.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cast.creator_channel_name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-12 w-12 border-4 border-primary rounded-full border-t-transparent"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      
      {/* Hero Section */}
      <div className="relative">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-100 rounded-full opacity-50 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-green-100 rounded-full opacity-50 blur-3xl" />
        </div>
        
        {/* Hero Content */}
        <div className="relative px-4 py-16 md:py-20">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              
              {/* Left Column - Title & Description */}
              <motion.div 
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="space-y-6"
              >
                <div>
                  <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent mb-4">
                    Fishing Casts
                  </h1>
                  <p className="text-xl text-gray-600 leading-relaxed mb-8">
                    Discover amazing fishing videos, tutorials, and adventures from our community creators. 
                    Watch, learn, and connect with fellow anglers.
                  </p>
                  
                  {/* Search */}
                  <div className="relative max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      placeholder="Search casts or creators..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-white/80 backdrop-blur-sm border-white/20"
                    />
                  </div>
                </div>
              </motion.div>

              {/* Right Column - Quick Stats */}
              <motion.div 
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="space-y-6"
              >
                
                {/* Cast Stats Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Video className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{stats?.casts || "155"}</div>
                    <div className="text-sm text-gray-600">Total Casts</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <TrendingUp className="h-6 w-6 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{filteredCasts.length}</div>
                    <div className="text-sm text-gray-600">Showing</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Fish className="h-6 w-6 text-blue-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{stats?.users || "8"}</div>
                    <div className="text-sm text-gray-600">Creators</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Activity className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">Live</div>
                    <div className="text-sm text-gray-600">Updates</div>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-8">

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
                <CastCard
                  key={cast.id}
                  cast={cast}
                  viewMode="grid"
                  userId={userId}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
        </div>
      </div>
    </div>
  );
}