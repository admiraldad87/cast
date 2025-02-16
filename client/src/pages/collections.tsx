import { useCollections } from "@/hooks/use-collections";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useState } from "react";

export default function Collections() {
  const { collections, isLoading, currentUserId } = useCollections(); // Assuming currentUserId holds the ID of the logged-in user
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
        <ToggleGroup
          type="single"
          value={filter}
          onValueChange={(value) => setFilter(value as "all" | "mine")}
        >
          <ToggleGroupItem value="all">All Collections</ToggleGroupItem>
          <ToggleGroupItem value="mine">My Collections</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCollections?.map((collection) => (
          <div key={collection.id} className="border rounded-lg p-4 relative">
            {" "}
            {/* Add position relative */}
            {collection.userId === currentUserId && ( // Check if the current user owns the collection
              <div className="absolute top-2 right-2 bg-red-500 text-white text-sm rounded-full px-2">
                X
              </div>
            )}
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-semibold">{collection.name}</h2>
              {!collection.isMyCollection && (
                <Button variant="outline" size="sm">
                  Follow
                </Button>
              )}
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
