import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CastForm from '@/components/casts/cast-form';
import { useUser } from "@/hooks/use-user";
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';

export default function AddCast() {
  const { user, isLoggedIn } = useUser();
  
  // If not logged in, show a guest view with login prompt
  if (!isLoggedIn) {
    return (
      <div className="max-w-3xl mx-auto">
        <Card className="border-2">
          <CardHeader className="space-y-2">
            <CardTitle className="text-3xl font-bold">Share Your Cast</CardTitle>
            <p className="text-muted-foreground">
              Share your fishing experience with the community. Add a video from YouTube or other platforms.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-6 bg-muted/30 rounded-lg text-center space-y-4">
              <h3 className="text-xl font-semibold">Login Required</h3>
              <p>
                You need to log in or create an account to share your own fishing casts.
                Join our community to start sharing your experiences!
              </p>
              <div className="flex justify-center gap-4 mt-4">
                <Link href={`/login?ref=${encodeURIComponent(window.location.pathname)}`}>
                  <Button variant="default" size="lg">
                    Log In
                  </Button>
                </Link>
                <Link href={`/login?mode=register&ref=${encodeURIComponent(window.location.pathname)}`}>
                  <Button variant="outline" size="lg">
                    Register
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // For logged-in users, show the normal form
  return (
    <div className="max-w-3xl mx-auto">
      <Card className="border-2">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-bold">Share Your Cast</CardTitle>
          <p className="text-muted-foreground">
            Share your fishing experience with the community. Add a video from YouTube or other platforms.
          </p>
        </CardHeader>
        <CardContent>
          <CastForm />
        </CardContent>
      </Card>
    </div>
  );
}