import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ResilientImage } from "@/components/ui/resilient-image";
import {
  MapPin,
  Users,
  Bell,
  MessageSquare,
  Activity,
  Award,
  Heart,
  Droplets,
  BarChart,
  ThumbsUp,
  Smartphone,
  Zap,
} from "lucide-react";

export default function PurposePage() {
  const [, navigate] = useLocation();

  return (
    <div className="container max-w-6xl mx-auto px-4 py-10 md:py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
          Why OurCasts?
        </h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          Discover why thousands of creek fishing enthusiasts trust OurCasts as their go-to platform for creek data, fishing insights, and community connections.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
        {/* Feature: Real-time Creek Data */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Real-time Creek Data
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Access up-to-the-minute water levels, flow rates, and conditions for hundreds of creeks across Ohio, Indiana, Kentucky, Tennessee, and Pennsylvania through our USGS Water Data API integration.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Feature: Intelligent Notifications */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              Intelligent Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Stay informed with customizable alerts for your favorite creeks. Receive notifications through the app, email, or SMS when water conditions change or new casts are added.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Feature: Creator Community */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Creator Community
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Join our thriving community of fishing enthusiasts sharing their experiences, tips, and catches. Follow your favorite creators and progress through our 30-level creator progression system.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Feature: Interactive Creek Maps */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Interactive Creek Maps
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Explore detailed maps of fishing locations with user-contributed metadata, hotspots, and historical data to find the perfect fishing spot for your next adventure.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Feature: Social Engagement */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-primary" />
              Social Engagement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Like and collect your favorite casts, join discussions, and build connections with fellow anglers. Our platform makes it easy to engage with content you love.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Feature: Multi-platform Access */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-primary" />
              Multi-platform Access
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Access OurCasts from any device with our responsive web application, ensuring you can check creek conditions and engage with the community wherever you are.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Feature: Creator Recognition */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              Creator Recognition
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Progress from Tadpole Hatchling to Watershed Wizard in our 30-level creator system. Earn badges, unlock perks, and gain recognition as you contribute quality content to the community.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Feature: Comprehensive Creek Insights */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5 text-primary" />
              Creek Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Gain insights from historical data trends, peak fishing times, and seasonal patterns for your favorite creeks to maximize your fishing success.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Feature: Rapid Updates */}
        <Card className="transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Rapid Updates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Real-time WebSocket technology keeps your dashboard updated instantly as conditions change, ensuring you always have the latest information.
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      <div className="bg-gradient-to-r from-primary/10 to-blue-500/10 rounded-xl p-8 mb-12">
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Join Our Growing Community</h2>
          <p className="text-lg mb-8">
            OurCasts is more than just a fishing app—it's a thriving ecosystem of passionate anglers sharing knowledge, experiences, and the joy of creek fishing.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button 
              size="lg" 
              className="bg-primary hover:bg-primary/90 text-white font-medium"
              onClick={() => navigate("/login")}
            >
              Sign Up Now
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="border-primary text-primary hover:bg-primary/10"
              onClick={() => navigate("/")}
            >
              Explore Features
            </Button>
          </div>
        </div>
      </div>

      {/* Feature Showcase Section */}
      <div className="mb-16">
        <h2 className="text-3xl font-bold text-center mb-8">Experience OurCasts in Action</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Showcase Item 1: Real-time Creek Data */}
          <div className="bg-gradient-to-br from-background to-background/95 rounded-xl overflow-hidden shadow-lg border border-primary/20">
            <div className="p-6">
              <h3 className="text-xl font-bold flex items-center gap-2 mb-3">
                <Activity className="h-5 w-5 text-primary" />
                Real-time Creek Monitoring
              </h3>
              <p className="text-muted-foreground mb-4">
                Get instant access to comprehensive creek data across multiple states, with real-time updates on water levels, flow rates, and more.
              </p>
            </div>
            <div className="relative h-[300px] bg-black/5 overflow-hidden">
              <ResilientImage 
                src="/images/image_1745976040575.png" 
                alt="Creek data dashboard showing water levels and flow rates" 
                className="object-cover w-full h-full object-center"
                fallbackSources={[
                  "/attached_assets/image_1745976040575.png",
                  "/uploads/2910f56bac7cd5afd27b7c84d5f5c4df.jpg", 
                  "/lure-images/crankbait.svg"
                ]}
                placeholderUrl="https://placehold.co/600x400/e6f7ff/0099cc?text=Creek+Data+Dashboard"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                <p className="text-white text-sm font-medium">
                  Live monitoring dashboard with customizable alerts
                </p>
              </div>
            </div>
          </div>

          {/* Showcase Item 2: Creator Community */}
          <div className="bg-gradient-to-br from-background to-background/95 rounded-xl overflow-hidden shadow-lg border border-primary/20">
            <div className="p-6">
              <h3 className="text-xl font-bold flex items-center gap-2 mb-3">
                <Award className="h-5 w-5 text-primary" />
                Creator Progression System
              </h3>
              <p className="text-muted-foreground mb-4">
                Progress through 30 achievement levels from Tadpole Hatchling to Watershed Wizard as you contribute quality content to the community.
              </p>
            </div>
            <div className="relative h-[300px] bg-black/5 overflow-hidden">
              <ResilientImage 
                src="/images/IMG_7423.png" 
                alt="Creator progression levels showing achievements and rewards" 
                className="object-cover w-full h-full object-center"
                fallbackSources={[
                  "/attached_assets/IMG_7423.png",
                  "/uploads/c54b85daeef50bdb1afc64f437da9d73.png",
                  "/lure-images/spinnerbait.svg"
                ]}
                placeholderUrl="https://placehold.co/600x400/f0e6ff/6600cc?text=Creator+Progression+System"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                <p className="text-white text-sm font-medium">
                  Extensive creator levels with custom requirements and perks
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Showcase Item 3: Multi-channel Notifications */}
          <div className="bg-gradient-to-br from-background to-background/95 rounded-xl overflow-hidden shadow-lg border border-primary/20 lg:col-span-2">
            <div className="p-6">
              <h3 className="text-xl font-bold flex items-center gap-2 mb-3">
                <Bell className="h-5 w-5 text-primary" />
                Multi-channel Smart Notifications
              </h3>
              <p className="text-muted-foreground mb-4">
                Stay informed with your preferred notification channels - receive alerts through the app, email, or SMS when conditions change or new content is added.
              </p>
            </div>
            <div className="relative h-[300px] bg-black/5 overflow-hidden">
              <ResilientImage 
                src="/images/current-casts-logo.jpg" 
                alt="Notification preferences showing SMS, email and in-app options" 
                className="object-cover w-full h-full object-center"
                fallbackSources={[
                  "/attached_assets/current-casts-logo.jpg",
                  "/uploads/2910f56bac7cd5afd27b7c84d5f5c4df.jpg",
                  "/lure-images/crankbait.svg"
                ]}
                placeholderUrl="https://placehold.co/800x400/ffe6e6/cc0000?text=Multi-channel+Notifications"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                <p className="text-white text-sm font-medium">
                  Customize which notifications you receive and how you receive them
                </p>
              </div>
            </div>
          </div>

          {/* Showcase Item 4: Mobile Access */}
          <div className="bg-gradient-to-br from-background to-background/95 rounded-xl overflow-hidden shadow-lg border border-primary/20">
            <div className="p-6">
              <h3 className="text-xl font-bold flex items-center gap-2 mb-3">
                <Smartphone className="h-5 w-5 text-primary" />
                Cross-platform Access
              </h3>
              <p className="text-muted-foreground mb-4">
                Access your favorite creeks and casts from any device with our responsive design and mobile-first approach.
              </p>
            </div>
            <div className="relative h-[300px] bg-black/5 overflow-hidden">
              <ResilientImage 
                src="/images/original-23c8c3af4bc6d1367520db446a80efc2 (1).webp" 
                alt="Mobile view of the OurCasts application" 
                className="object-cover w-full h-full object-center"
                fallbackSources={[
                  "/attached_assets/original-23c8c3af4bc6d1367520db446a80efc2 (1).webp",
                  "/uploads/cd87b8d0a6fbdd2eaa5a84a99b6abc00.jpg",
                  "/lure-images/topwater.svg"
                ]}
                placeholderUrl="https://placehold.co/600x400/e6ffec/009933?text=Mobile+Experience"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                <p className="text-white text-sm font-medium">
                  Optimized mobile experience for on-the-go access
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold mb-6">What Our Users Say</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <p className="italic mb-4">
                "OurCasts has completely transformed how I approach creek fishing. The real-time data and community insights have helped me catch more fish than ever before!"
              </p>
              <p className="font-semibold">— Mike R., Bass Enthusiast</p>
            </CardContent>
          </Card>
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <p className="italic mb-4">
                "I love the creator progression system. It keeps me motivated to share my fishing experiences and I've met amazing people through the platform."
              </p>
              <p className="font-semibold">— Sarah T., Creek Explorer</p>
            </CardContent>
          </Card>
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <p className="italic mb-4">
                "The notifications feature is a game-changer. I get alerts when my favorite creeks hit optimal conditions, so I never miss a perfect fishing opportunity."
              </p>
              <p className="font-semibold">— Jason K., Weekend Angler</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}