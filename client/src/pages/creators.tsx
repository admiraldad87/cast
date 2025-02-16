                      import { useQuery } from '@tanstack/react-query';
                      import { Card } from '@/components/ui/card';
                      import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
                      import { Link } from 'wouter';
                      import { Video, Heart, Share, Search } from 'lucide-react';
                      import type { Creator, Cast } from '@db/schema';
                      import { Input } from '@/components/ui/input';
                      import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
                      import { useState } from 'react';
                      import Masonry from 'react-masonry-css';
                      import { Button } from '@/components/ui/button';
                      import { useToast } from '@/hooks/use-toast';

                      const creatorTypes = [
                        { value: 'bass', label: 'Bass Fishing' },
                        { value: 'catfish', label: 'Catfishing' },
                        { value: 'panfish', label: 'Panfishing' },
                        { value: 'muskie', label: 'Muskie Fishing' },
                        { value: 'multi', label: 'Multi-Species' }
                      ];

                      type CreatorWithCasts = Creator & {
                        casts?: Cast[];
                      };

                      export default function CreatorsPage() {
                        const [search, setSearch] = useState('');
                        const [selectedType, setSelectedType] = useState<string>("all");
                        const { data: creators, isLoading } = useQuery<CreatorWithCasts[]>({
                          queryKey: ['/api/creators'],
                        });

                        const { data: creatorStats } = useQuery<Record<number, { totalCasts: number; totalLikes: number; totalShares: number; }>>({
                          queryKey: ['/api/creators/stats'],
                        });

                        const { toast } = useToast();

                        const handleFollow = async (creatorId: number) => {
                          try {
                            const response = await fetch(`/api/creators/${creatorId}/follow`, { method: 'POST' });
                            if (!response.ok) throw new Error('Could not follow creator');
                            toast({ description: "Now following the creator!" });
                          } catch (error) {
                            console.error("Follow error:", error);
                            toast({ description: "Failed to follow creator", variant: "destructive" });
                          }
                        };

                        // Filter creators based on search and type
                        const filteredCreators = creators?.filter(creator => {
                          const matchesSearch = !search || 
                            creator.creator_channel_name.toLowerCase().includes(search.toLowerCase()) ||
                            creator.creator_channel_description?.toLowerCase().includes(search.toLowerCase());

                          const matchesType = selectedType === 'all' || creator.creator_type === selectedType;

                          return matchesSearch && matchesType;
                        });

                        if (isLoading) {
                          return (
                            <div className="flex items-center justify-center min-h-screen">
                              <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                            </div>
                          );
                        }

                        return (
                          <div className="container mx-auto px-4 py-8 space-y-8">
                            {/* Header Section */}
                            <div className="space-y-6">
                              <div className="flex flex-col space-y-2">
                                <h1 className="text-4xl font-bold">Fishing Content Creators</h1>
                                <p className="text-muted-foreground text-lg">
                                  Discover amazing fishing enthusiasts sharing their best catches and techniques.
                                </p>
                              </div>

                              {/* Search and Filter Section */}
                              <div className="flex flex-col sm:flex-row gap-4">
                                <div className="relative flex-1">
                                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                  <Input
                                    placeholder="Search creators..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9"
                                  />
                                </div>
                                <ToggleGroup
                                  type="single"
                                  value={selectedType}
                                  onValueChange={(value) => value && setSelectedType(value)}
                                  className="flex flex-wrap gap-2"
                                >
                                  {creatorTypes.map((type) => (
                                    <ToggleGroupItem
                                      key={type.value}
                                      value={type.value}
                                      className="px-3 py-2"
                                    >
                                      {type.label}
                                    </ToggleGroupItem>
                                  ))}
                                </ToggleGroup>
                              </div>
                            </div>

                            {/* Creators Grid */}
                            <Masonry
                              breakpointCols={{
                                default: 3,
                                1100: 2,
                                700: 1
                              }}
                              className="flex -ml-6"
                              columnClassName="pl-6"
                            >
                              {filteredCreators?.map((creator) => (
                                <Link key={creator.id} href={`/creator/${creator.id}`}>
                                  <Card className="group mb-6 p-4 h-full transition-all hover:shadow-lg hover:scale-[1.02] bg-white border-orange-200/40 rounded-xl">
                                    <div className="flex flex-col h-full space-y-4">
                                      {/* Creator Info */}
                                      <div className="flex items-start gap-4">
                                        <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                                          <AvatarImage src={creator.avatarUrl || undefined} />
                                          <AvatarFallback>{creator.creator_channel_name[0]}</AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1 min-w-0">
                                          <h2 className="text-xl font-semibold truncate group-hover:text-primary transition-colors">
                                            {creator.creator_channel_name}
                                          </h2>
                                          {/* Moved Creator Type Tag Below Name */}
                                          <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">
                                            {creatorTypes.find(t => t.value === creator.creator_type)?.label || 'All Types'}
                                          </span>
                                        </div>
                                      </div>

                                      {/* Statistics */}
                                      <div className="grid grid-cols-3 gap-4 mt-auto">
                                        <div className="space-y-1 text-center p-3 rounded-lg bg-orange-50/40">
                                          <Video className="h-4 w-4 mx-auto text-primary" />
                                          <p className="text-lg font-semibold">{creatorStats?.[creator.id]?.totalCasts || 0}</p>
                                          <p className="text-xs text-muted-foreground">Total Casts</p>
                                        </div>
                                        <div className="space-y-1 text-center p-3 rounded-lg bg-orange-50/40">
                                          <Heart className="h-4 w-4 mx-auto text-red-500" />
                                          <p className="text-lg font-semibold">{creatorStats?.[creator.id]?.totalLikes || 0}</p>
                                          <p className="text-xs text-muted-foreground">Total Likes</p>
                                        </div>
                                        <div className="space-y-1 text-center p-3 rounded-lg bg-orange-50/40">
                                          <Share className="h-4 w-4 mx-auto text-blue-500" />
                                          <p className="text-lg font-semibold">{creatorStats?.[creator.id]?.totalShares || 0}</p>
                                          <p className="text-xs text-muted-foreground">Total Shares</p>
                                        </div>
                                      </div>

                                      {/* Created Follow Button */}
                                      <Button onClick={() => handleFollow(creator.id)} className="w-full mt-4">
                                        Follow Creator
                                      </Button>

                                      {/* Moved Recent Casts below the statistics */}
                                      {creator.casts && creator.casts.length > 0 && (
                                        <div className="space-y-2">
                                          <h3 className="text-sm font-medium text-muted-foreground">Recent Casts</h3>
                                          <div className="grid grid-cols-2 gap-2">
                                            {creator.casts.slice(0, 2).map((cast) => (
                                              <div key={cast.id} className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                                                <img
                                                  src={cast.thumbnailUrl || ''}
                                                  alt={cast.title}
                                                  className="object-cover w-full h-full"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                                                <div className="absolute bottom-2 left-2 right-2">
                                                  <p className="text-xs text-white line-clamp-2">{cast.title}</p>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </Card>
                                </Link>
                              ))}
                            </Masonry>
                          </div>
                        );
                      }