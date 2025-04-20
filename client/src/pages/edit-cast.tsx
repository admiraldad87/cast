
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CastForm from '@/components/casts/cast-form';
import { useUser } from "@/hooks/use-user";
import { Button } from '@/components/ui/button';
import { Link, useParams } from 'wouter';
import { Skeleton } from '@/components/ui/skeleton';

export default function EditCast() {
  const { id } = useParams();
  const { user, isLoggedIn } = useUser();
  const [cast, setCast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCast = async () => {
      try {
        const response = await fetch(`/api/casts/${id}`);
        console.log('Raw API Response:', {
          status: response.status,
          statusText: response.statusText,
          headers: Object.fromEntries(response.headers.entries())
        });
        const data = await response.json();
        console.log('Parsed Cast Data:', data);
        if (!response.ok) throw new Error('Cast not found');
        setCast(data);
      } catch (err) {
        console.error('Error fetching cast:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchCast();
  }, [id]);

  if (!isLoggedIn) {
    return (
      <div className="max-w-3xl mx-auto">
        <Card className="border-2">
          <CardHeader className="space-y-2">
            <CardTitle className="text-3xl font-bold">Edit Cast</CardTitle>
            <p className="text-muted-foreground">
              You need to be logged in to edit casts.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-6 bg-muted/30 rounded-lg text-center space-y-4">
              <h3 className="text-xl font-semibold">Login Required</h3>
              <p>
                Please log in to edit your casts.
              </p>
              <div className="flex justify-center gap-4 mt-4">
                <Link href={`/login?ref=${encodeURIComponent(window.location.pathname)}`}>
                  <Button variant="default" size="lg">
                    Log In
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto">
        <Card className="border-2">
          <CardHeader className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-full" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto">
        <Card className="border-2">
          <CardHeader className="space-y-2">
            <CardTitle className="text-3xl font-bold">Cast Not Found</CardTitle>
            <p className="text-muted-foreground">
              The cast you're trying to edit could not be found.
            </p>
          </CardHeader>
          <CardContent>
            <Link href="/casts">
              <Button>Return to Casts</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <Card className="border-2">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-bold">Edit Cast</CardTitle>
          <p className="text-muted-foreground">
            Update your cast information below.
          </p>
        </CardHeader>
        <CardContent>
          <CastForm isEditing={true} initialData={cast} />
        </CardContent>
      </Card>
    </div>
  );
}
