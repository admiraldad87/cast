import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Fish, MapPin, Calendar, CheckCircle, Plus, Search, Trophy } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface CatchSubmission {
  id: number;
  species: string;
  weight: number;
  length: number;
  imageUrl: string;
  additionalImages: string[];
  description: string;
  lureUsed: string;
  technique: string;
  weatherConditions: string;
  waterTemperature: number;
  coordinates: { lat: number; lng: number };
  isVerified: boolean;
  verifiedAt: Date;
  bassCoinsAwarded: number;
  createdAt: Date;
  user: {
    id: number;
    username: string;
    avatarUrl: string;
  };
  creek: {
    id: number;
    name: string;
    state: string;
  };
  verifiedBy: {
    id: number;
    username: string;
  } | null;
}

export default function CatchSubmissions() {
  const [search, setSearch] = useState("");
  const [species, setSpecies] = useState("");
  const [verified, setVerified] = useState("");
  const [page, setPage] = useState(1);

  const { data: catches, isLoading: catchesLoading } = useQuery<CatchSubmission[]>({
    queryKey: ["/api/catches", { species, verified, page }],
  });

  const { data: featured } = useQuery<CatchSubmission[]>({
    queryKey: ["/api/catches/featured"],
  });

  const formatWeight = (weight: number) => {
    return weight ? `${weight} lbs` : "Weight not recorded";
  };

  const formatLength = (length: number) => {
    return length ? `${length}"` : "Length not recorded";
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Catch Submissions</h1>
            <p className="text-muted-foreground mt-2">
              Share your fishing successes and see what others are catching
            </p>
          </div>
          <Button asChild>
            <Link href="/catches/submit">
              <Plus className="w-4 h-4 mr-2" />
              Submit Catch
            </Link>
          </Button>
        </div>

        {/* Featured Catches */}
        {featured && featured.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              <h2 className="text-2xl font-semibold">Featured Catches</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((catch_) => (
                <Card key={catch_.id} className="hover:shadow-lg transition-shadow">
                  <div className="relative">
                    <img
                      src={catch_.imageUrl}
                      alt={`${catch_.species} catch`}
                      className="w-full h-48 object-cover rounded-t-lg"
                    />
                    {catch_.isVerified && (
                      <Badge className="absolute top-2 right-2 bg-green-500">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Verified
                      </Badge>
                    )}
                  </div>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center justify-between">
                      <span>{catch_.species}</span>
                      <div className="text-sm text-muted-foreground">
                        {formatWeight(catch_.weight)} • {formatLength(catch_.length)}
                      </div>
                    </CardTitle>
                    <CardDescription className="line-clamp-2">
                      {catch_.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {catch_.creek && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          {catch_.creek.name}, {catch_.creek.state}
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={catch_.user.avatarUrl} />
                            <AvatarFallback>{catch_.user.username[0]}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-muted-foreground">
                            {catch_.user.username}
                          </span>
                        </div>
                        <Button asChild size="sm">
                          <Link href={`/catches/${catch_.id}`}>
                            View Details
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <Select value={species} onValueChange={setSpecies}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="All Species" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Species</SelectItem>
                  <SelectItem value="bass">Bass</SelectItem>
                  <SelectItem value="trout">Trout</SelectItem>
                  <SelectItem value="pike">Pike</SelectItem>
                  <SelectItem value="walleye">Walleye</SelectItem>
                  <SelectItem value="catfish">Catfish</SelectItem>
                  <SelectItem value="salmon">Salmon</SelectItem>
                </SelectContent>
              </Select>
              <Select value={verified} onValueChange={setVerified}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="All Catches" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Catches</SelectItem>
                  <SelectItem value="true">Verified Only</SelectItem>
                  <SelectItem value="false">Pending Verification</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Catches Grid */}
        {catchesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <div className="h-48 bg-gray-200 rounded-t-lg animate-pulse" />
                <CardHeader>
                  <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                </CardHeader>
                <CardContent>
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {catches?.map((catch_) => (
              <Card key={catch_.id} className="hover:shadow-lg transition-shadow">
                <div className="relative">
                  <img
                    src={catch_.imageUrl}
                    alt={`${catch_.species} catch`}
                    className="w-full h-48 object-cover rounded-t-lg"
                  />
                  {catch_.isVerified && (
                    <Badge className="absolute top-2 right-2 bg-green-500">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Verified
                    </Badge>
                  )}
                  {catch_.bassCoinsAwarded > 0 && (
                    <Badge className="absolute top-2 left-2 bg-yellow-500">
                      +{catch_.bassCoinsAwarded} BC
                    </Badge>
                  )}
                </div>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between">
                    <span>{catch_.species}</span>
                    <div className="text-sm text-muted-foreground">
                      {formatWeight(catch_.weight)} • {formatLength(catch_.length)}
                    </div>
                  </CardTitle>
                  <CardDescription className="line-clamp-2">
                    {catch_.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {catch_.lureUsed && (
                      <div className="text-sm text-muted-foreground">
                        <strong>Lure:</strong> {catch_.lureUsed}
                      </div>
                    )}
                    {catch_.creek && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4" />
                        {catch_.creek.name}, {catch_.creek.state}
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      {formatDistanceToNow(new Date(catch_.createdAt))} ago
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar className="w-6 h-6">
                          <AvatarImage src={catch_.user.avatarUrl} />
                          <AvatarFallback>{catch_.user.username[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm text-muted-foreground">
                          {catch_.user.username}
                        </span>
                      </div>
                      <Button asChild size="sm">
                        <Link href={`/catches/${catch_.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!catchesLoading && catches && catches.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Fish className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Catches Found</h3>
              <p className="text-muted-foreground mb-4">
                Be the first to share your fishing success!
              </p>
              <Button asChild>
                <Link href="/catches/submit">
                  Submit First Catch
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}