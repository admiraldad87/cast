import { useCollections } from "@/hooks/use-collections";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useState } from "react";
import { Trash } from 'lucide-react'; // Assuming you are using lucide-react for icons

export default function Collections() {
  const { collections, isLoading, currentUserId, deleteCollection } = useCollections(); // Assuming currentUserId holds the ID of the logged-in user and deleteCollection is a function from the hook.
  const [filter, setFilter] = useState<"all" | "mine">("all");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  const filteredCollections = collections?.filter((collection) =>
    filter === "all" ? true : collection.userId === currentUserId,
  );

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Collections</h1>
        {user && (
          <ToggleGroup
            type="single"
            value={filter}
            onValueChange={(value) => setFilter(value as "all" | "mine")}
          >
            <ToggleGroupItem value="all">All Collections</ToggleGroupItem>
            <ToggleGroupItem value="mine">My Collections</ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCollections?.map((collection) => (
          <div key={collection.id} className="border rounded-lg p-4 relative">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-semibold">{collection.name}</h2>
              <div className="flex gap-2">
                {!collection.isMyCollection ? (
                  <Button variant="outline" size="sm">Follow</Button>
                ) : (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this collection?')) {
                        deleteCollection(collection.id);
                      }
                    }}
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                )}
                {collection.userId === currentUserId && (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this collection?')) {
                        deleteCollection(collection.id);
                      }
                    }}
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            <p className="text-gray-600 mb-4">{collection.description}</p>
            <div className="text-sm text-gray-500">
              <span>{collection.items?.length || 0} items</span>
              {collection.user && (
                <span className="ml-2">by {collection.user.username}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}