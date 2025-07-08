import React from 'react';
import { useFeaturedCasts } from '@/hooks/use-featured-casts';
import CastCard from '@/components/casts/cast-card';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { useUser } from '@/hooks/use-user';

export default function FeaturedCastsPage() {
  const { data: featuredCasts, isLoading, error } = useFeaturedCasts();
  const { user } = useUser();
  const isAdmin = user?.isAdmin;

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-2xl font-bold text-red-500 mb-4">Error Loading Featured Casts</h2>
        <p className="mb-4">There was a problem loading the featured casts. Please try again later.</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  if (!featuredCasts || featuredCasts.length === 0) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-2xl font-bold mb-4">No Featured Casts</h2>
        <p className="mb-4">There are currently no featured casts. Check back later!</p>
        <Button asChild>
          <Link href="/latest-casts">Browse Latest Casts</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-row justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Featured Casts</h1>
        {isAdmin && (
          <Button asChild variant="outline">
            <Link href="/admin/featured-casts">Manage Featured Casts</Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {featuredCasts.map((featured) => (
          <CastCard
            key={featured.id}
            cast={{
              id: featured.cast.id,
              title: featured.cast.title,
              url: featured.cast.url,
              description: featured.cast.description,
              thumbnailUrl: featured.cast.thumbnailUrl,
              createdAt: featured.cast.createdAt,
              creator: featured.cast.creator,
              category: featured.cast.category,
              owner: featured.cast.owner
            }}
          />
        ))}
      </div>
    </div>
  );
}