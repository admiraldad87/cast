
import { useCollections } from '@/hooks/use-collections';

export default function Collections() {
  const { collections, isLoading } = useCollections();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">My Collections</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {collections?.map((collection) => (
          <div key={collection.id} className="border rounded-lg p-4">
            <h2 className="text-xl font-semibold mb-2">{collection.name}</h2>
            <p className="text-gray-600 mb-4">{collection.description}</p>
            <p className="text-sm text-gray-500">
              {collection.items?.length || 0} items
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
