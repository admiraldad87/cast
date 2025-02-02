
import { useCollections } from '@/hooks/use-collections';
import CastCard from '@/components/casts/cast-card';
import { Card, CardContent } from '@/components/ui/card';
import Masonry from 'react-masonry-css';

const breakpointColumns = {
  default: 3,
  1536: 3,
  1280: 3,
  1024: 2,
  768: 2,
  640: 1
};

export default function CollectionsPage() {
  const { collections, isLoading } = useCollections();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-primary">My Collections</h1>
      </div>

      {(!collections || collections.length === 0) && (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-muted-foreground">
            No collections yet
          </CardContent>
        </Card>
      )}

      <Masonry
        breakpointCols={breakpointColumns}
        className="flex -ml-6 w-auto"
        columnClassName="pl-6 bg-clip-padding"
      >
        {collections?.map((collection) => (
          <div key={collection.id} className="mb-6 break-inside-avoid">
            <Card className="h-full bg-white border shadow-sm hover:shadow-md transition-shadow duration-200">
              <CardContent className="p-4">
                <h2 className="text-xl font-semibold mb-2">{collection.name}</h2>
                {collection.description && (
                  <p className="text-muted-foreground mb-4">{collection.description}</p>
                )}
                <div className="space-y-4">
                  {collection.items?.map((item) => (
                    <CastCard key={item.castId} cast={item.cast} />
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </Masonry>
    </div>
  );
}
