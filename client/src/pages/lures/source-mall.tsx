import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Helmet } from 'react-helmet';

export default function SourceMallPage() {
  const { source } = useParams();
  const [search, setSearch] = useState('');

  // Fetch lures for the given source
  const { data, isLoading } = useQuery({
    queryKey: ['/api/lures', source],
    queryFn: async () => {
      const res = await fetch(`/api/lures?source=${encodeURIComponent(source)}`);
      if (!res.ok) throw new Error('Failed to load lures');
      return res.json();
    }
  });

  const lures = data?.lures || [];
  const filteredLures = lures.filter(lure =>
    lure.name.toLowerCase().includes(search.toLowerCase()) ||
    (lure.description && lure.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <Helmet>
        <title>{source} Lure Mall | OurCasts</title>
      </Helmet>
      <h1 className="text-3xl font-bold mb-6">{source} Lure Mall</h1>
      <Input
        placeholder="Search lures..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="mb-6 max-w-md"
      />
      {isLoading ? (
        <div>Loading...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {filteredLures.map(lure => (
            <Card key={lure.id}>
              <CardContent className="p-4">
                <div className="font-bold text-lg mb-2">{lure.name}</div>
                <div className="mb-2 text-sm text-gray-600">{lure.brand}</div>
                {lure.featuredImage && (
                  <img src={lure.featuredImage} alt={lure.name} className="w-full h-32 object-contain mb-2" />
                )}
                <div className="mb-2">{lure.description}</div>
                <div className="flex flex-wrap gap-2 mb-2">
                  {lure.prices && lure.prices.length > 0 && (
                    <Badge variant="secondary">
                      {lure.prices[0].price ? `$${parseFloat(lure.prices[0].price).toFixed(2)}` : 'N/A'}
                    </Badge>
                  )}
                  {lure.prices && lure.prices[0]?.inStock && (
                    <Badge variant="success">In Stock</Badge>
                  )}
                </div>
                <Button asChild className="w-full mt-2">
                  <a href={`/lures/${lure.slug}`}>View Details</a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
