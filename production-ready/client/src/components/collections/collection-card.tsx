import { useState } from "react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Trash, BookmarkPlus, BookmarkMinus, Eye, EyeOff, LockClosedIcon, Globe } from "lucide-react";
import { useCollections } from "@/hooks/use-collections";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface CollectionCardProps {
  collection: any;
  canFollow: boolean;
  isOwner: boolean;
  onDeleteClick: (id: number) => void;
  className?: string;
}

export default function CollectionCard({ 
  collection, 
  canFollow, 
  isOwner, 
  onDeleteClick,
  className = "" 
}: CollectionCardProps) {
  const { followCollection, unfollowCollection } = useCollections();
  const { toast } = useToast();
  const [isHovered, setIsHovered] = useState(false);

  // Generate a placeholder image color based on collection name
  const generatePlaceholderColor = (name: string) => {
    const colors = [
      "bg-blue-100", "bg-green-100", "bg-yellow-100", 
      "bg-purple-100", "bg-pink-100", "bg-indigo-100"
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const placeholderColor = generatePlaceholderColor(collection.name);

  const handleFollowToggle = async () => {
    try {
      if (collection.isFollowing) {
        await unfollowCollection(collection.id);
      } else {
        await followCollection(collection.id);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const isPublic = collection.isPublic !== false; // Default to true if not specified

  return (
    <Card 
      className={`overflow-hidden transition-all hover:shadow-md ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar className={`h-10 w-10 ${placeholderColor}`}>
              {collection.coverUrl ? (
                <AvatarImage src={collection.coverUrl} alt={collection.name} />
              ) : null}
              <AvatarFallback>
                {collection.name[0]?.toUpperCase() || "C"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-lg">{collection.name}</h3>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground">
                        {isPublic ? (
                          <Globe className="h-4 w-4" />
                        ) : (
                          <EyeOff className="h-4 w-4" />
                        )}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      {isPublic ? "Public collection" : "Private collection"}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              {collection.user && (
                <span className="text-xs text-muted-foreground">
                  by {collection.user.username}
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {isOwner && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => onDeleteClick(collection.id)}
                className="text-red-500 hover:text-red-600 hover:bg-red-50"
              >
                <Trash className="h-4 w-4" />
              </Button>
            )}
            {canFollow && !isOwner && isPublic && (
              <Button
                variant={collection.isFollowing ? "default" : "outline"}
                size="sm"
                onClick={handleFollowToggle}
                className={collection.isFollowing ? 
                  "bg-primary text-primary-foreground hover:bg-primary/90" : 
                  "border-primary text-primary hover:bg-primary/10"
                }
              >
                {collection.isFollowing ? (
                  <><BookmarkMinus className="h-4 w-4 mr-1" /> Unfollow</>
                ) : (
                  <><BookmarkPlus className="h-4 w-4 mr-1" /> Follow</>
                )}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-2">
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4 h-10">
          {collection.description || "No description provided"}
        </p>
        
        <div className="flex justify-between items-center">
          <Badge variant="outline" className="bg-muted/50">
            {collection.items?.length || 0} {collection.items?.length === 1 ? "item" : "items"}
          </Badge>
          
          <Button
            variant="ghost"
            size="sm"
            className="text-primary hover:text-primary/80 hover:bg-primary/10"
            asChild
          >
            <a href={`/collections/${collection.id}`}>
              <Eye className="h-4 w-4 mr-1" /> View
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}