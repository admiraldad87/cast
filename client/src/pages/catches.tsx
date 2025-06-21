import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Fish, MapPin, Weight, Ruler, Award, Plus } from "lucide-react";
import { Link } from "wouter";

interface CatchSubmission {
  id: number;
  species: string;
  weight: number;
  length: number;
  imageUrl: string;
  description: string;
  lureUsed: string;
  technique: string;
  weatherConditions: string;
  waterTemperature: number;
  isVerified: boolean;
  bassCoinssAwarded: number;
  createdAt: string;
  user: {
    id: number;
    username: string;
    avatarUrl: string;
  };
}

export default function CatchesPage() {
  const { data: catches, isLoading } = useQuery({
    queryKey: ["/api/catch-submissions"],
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-gray-200 rounded-t-lg"></div>
              <CardContent className="p-4">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Catch Submissions</h1>
          <p className="text-muted-foreground">
            Share your fishing achievements with the community
          </p>
        </div>
        <Button asChild>
          <Link href="/catches/submit">
            <Plus className="w-4 h-4 mr-2" />
            Submit Catch
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {catches?.map((catchSubmission: CatchSubmission) => (
          <Card key={catchSubmission.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            <div className="relative">
              <img 
                src={catchSubmission.imageUrl} 
                alt={`${catchSubmission.species} catch`}
                className="w-full h-48 object-cover"
              />
              {catchSubmission.isVerified && (
                <Badge className="absolute top-2 right-2 bg-green-500">
                  <Award className="w-3 h-3 mr-1" />
                  Verified
                </Badge>
              )}
            </div>
            
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <Fish className="w-5 h-5" />
                {catchSubmission.species}
              </CardTitle>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <img 
                  src={catchSubmission.user.avatarUrl} 
                  alt={catchSubmission.user.username}
                  className="w-6 h-6 rounded-full"
                />
                {catchSubmission.user.username}
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <Weight className="w-4 h-4" />
                  {catchSubmission.weight} lbs
                </div>
                <div className="flex items-center gap-1">
                  <Ruler className="w-4 h-4" />
                  {catchSubmission.length}"
                </div>
              </div>
              
              <p className="text-sm text-muted-foreground line-clamp-2">
                {catchSubmission.description}
              </p>
              
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{catchSubmission.lureUsed}</Badge>
                <Badge variant="outline">{catchSubmission.technique}</Badge>
              </div>
              
              {catchSubmission.bassCoinssAwarded > 0 && (
                <div className="flex items-center gap-1 text-sm text-yellow-600">
                  <Award className="w-4 h-4" />
                  {catchSubmission.bassCoinssAwarded} Bass Coins Earned
                </div>
              )}
              
              <div className="text-xs text-muted-foreground">
                {new Date(catchSubmission.createdAt).toLocaleDateString()}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!catches?.length && (
        <div className="text-center py-12">
          <Fish className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No catches yet</h3>
          <p className="text-muted-foreground mb-4">
            Be the first to share your fishing achievement!
          </p>
          <Button asChild>
            <Link href="/catches/submit">
              <Plus className="w-4 h-4 mr-2" />
              Submit Your First Catch
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}