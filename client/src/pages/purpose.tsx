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

      <div className="text-center">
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