import { useState, useCallback, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCasts } from "@/hooks/use-casts";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { X, Loader2, Youtube, Video, Upload, Link, Cast as CastIcon } from "lucide-react";
import { SiTiktok } from "react-icons/si";
import type { Cast as CastModel, Category } from "@db/schema";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

interface VideoMetadata {
  title: string;
  description: string;
  thumbnailUrl: string;
}

interface CastFormProps {
  isEditing?: boolean;
  initialData?: any;
}

export default function CastForm({ isEditing = false, initialData = null }: CastFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [secondaryUrl, setSecondaryUrl] = useState("");
  const [existingCastId, setExistingCastId] = useState<number | null>(null);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleExistingCast = (castId: number) => {
    toast({
      title: "Cast Already Exists",
      description:
        "Would you like to edit the existing cast to add the alternate platform link?",
      action: (
        <Button onClick={() => setLocation(`/admin/casts?edit=${castId}`)}>
          Edit Existing Cast
        </Button>
      ),
    });
  };

  const { createCast, updateCast } = useCasts();
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingVideo, setIsFetchingVideo] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoMetadata, setVideoMetadata] = useState<VideoMetadata | null>(
    null,
  );
  const [videoType, setVideoType] = useState<"youtube" | "tiktok" | null>(null);

  const { user } = useUser();
  const { data: creators } = useQuery<any[]>({
    queryKey: ["/api/creators"],
    enabled: !!user?.isAdmin,
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Initialize form based on whether we're editing or creating a new cast
  const form = useForm<Partial<CastModel>>({
    defaultValues: isEditing && initialData
      ? {
          title: initialData.title || "",
          url: initialData.url || "",
          description: initialData.description || "",
          categoryId: initialData.categoryId ? String(initialData.categoryId) : undefined,
          thumbnailUrl: initialData.thumbnailUrl || "",
          creatorId: initialData.creatorId ? String(initialData.creatorId) : undefined,
          // Tags is handled separately by useState
        }
      : {
          title: "",
          url: "",
          description: "",
          categoryId: undefined,
          tags: [],
          thumbnailUrl: "",
          creatorId: undefined,
        },
  });

  // Initialize other state variables when in edit mode
  useEffect(() => {
    if (isEditing && initialData) {
      // Set the tags array
      setTags(initialData.tags || []);

      // Set thumbnail preview if it exists
      if (initialData.thumbnailUrl) {
        setThumbnailPreview(initialData.thumbnailUrl);
      }

      // Set secondary URL if it exists
      if (initialData.secondaryUrl) {
        setSecondaryUrl(initialData.secondaryUrl);
      }

      // Set existing cast ID
      setExistingCastId(initialData.id);

      // Determine video type from URL
      if (initialData.url) {
        const videoInfo = extractVideoId(initialData.url);
        if (videoInfo) {
          setVideoType(videoInfo.platform as "youtube" | "tiktok");
        }
      }
    }
  }, [isEditing, initialData]);

  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && e.currentTarget.value) {
      e.preventDefault();
      const newTag = e.currentTarget.value.trim().toLowerCase();
      if (newTag && !tags.includes(newTag) && tags.length < 5) {
        setTags([...tags, newTag]);
        e.currentTarget.value = "";
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const extractVideoId = (url: string) => {
    const youtubeRegex =
      /(?:youtube\.com\/(?:shorts\/|[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const tiktokRegex = /(?:tiktok\.com\/@[\w.-]+\/video\/)(\d+)/;

    const youtubeMatch = url.match(youtubeRegex);
    if (youtubeMatch) {
      setVideoType("youtube");
      return { platform: "youtube", id: youtubeMatch[1] };
    }

    const tiktokMatch = url.match(tiktokRegex);
    if (tiktokMatch) {
      setVideoType("tiktok");
      return { platform: "tiktok", id: tiktokMatch[1] };
    }

    setVideoType(null);
    return null;
  };

  const handleVideoUrlChange = useCallback(
    async (url: string) => {
      const videoInfo = extractVideoId(url);
      if (!videoInfo) return;

      setIsFetchingVideo(true);
      try {
        const response = await fetch(
          `/api/video-metadata?platform=${videoInfo.platform}&id=${videoInfo.id}`,
        );
        if (!response.ok) throw new Error("Failed to fetch video details");

        const metadata: VideoMetadata = await response.json();
        setVideoMetadata(metadata);

        // Auto-fill form fields
        form.setValue("title", metadata.title);
        form.setValue("description", metadata.description);
        form.setValue("thumbnailUrl", metadata.thumbnailUrl);
        setThumbnailPreview(metadata.thumbnailUrl);

        toast({
          title: "Video details fetched! 🎥",
          description: "Title and description have been automatically filled.",
        });
      } catch (error) {
        toast({
          title: "Error",
          description:
            "Could not fetch video details. Please fill in manually.",
          variant: "destructive",
        });
      } finally {
        setIsFetchingVideo(false);
      }
    },
    [form, toast],
  );

  const handleThumbnailChange = (url: string) => {
    setThumbnailPreview(url);
    form.setValue("thumbnailUrl", url);
    setThumbnailFile(null);
  };

  const handleThumbnailUpload = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }

    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setThumbnailFile(file);
    const previewUrl = URL.createObjectURL(file);
    setThumbnailPreview(previewUrl);
    form.setValue("thumbnailUrl", ""); // Clear URL when file is uploaded
  };

  async function onSubmit(data: Partial<CastModel>) {
    try {
      setIsLoading(true);
      setIsSubmitting(true); // Prevent double submission

      // If we have a file, we need to upload it first
      if (thumbnailFile) {
        setIsUploadingThumbnail(true);
        const formData = new FormData();
        formData.append("thumbnail", thumbnailFile);

        // Create abort controller for timeout handling
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          controller.abort();
        }, 30000); // 30 second timeout

        try {
          const uploadResponse = await fetch("/api/upload-thumbnail", {
            method: "POST",
            body: formData,
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (!uploadResponse.ok) {
            throw new Error("Failed to upload thumbnail");
          }

          const { url } = await uploadResponse.json();
          data.thumbnailUrl = url;
        } catch (error: any) {
          clearTimeout(timeoutId);
          if (error.name === 'AbortError') {
            throw new Error("Upload timeout - please try with a smaller image or check your connection");
          }
          throw error;
        } finally {
          setIsUploadingThumbnail(false);
        }
      }

      try {
        // Prepare the cast data with tags and secondaryUrl
        const castData = {
          ...data,
          tags,
          secondaryUrl,
        };

        // Handle editing vs creating new cast
        if (isEditing && initialData) {
          // Update existing cast
          await updateCast({ id: initialData.id, cast: castData });

          toast({
            title: "Success! 🎣",
            description: "Your cast has been updated successfully.",
          });

          // Navigate back to the cast details page or stay on edit page
          // depending on your application flow
          // setLocation(`/casts/${initialData.id}`);
        } else {
          // Create new cast
          await createCast(castData);

          toast({
            title: "Success! 🎣",
            description: "Your cast has been shared with the community.",
          });

          // Reset form for new cast creation
          form.reset();
          setTags([]);
          setThumbnailPreview("");
          setThumbnailFile(null);
          setVideoMetadata(null);
          setSecondaryUrl("");
        }
      } catch (error: any) {
        console.error(isEditing ? "Error updating cast:" : "Error creating cast:", error);
        const response = error.response?.data;

        if (!isEditing && response?.existingCastId && response?.suggestEdit) {
          handleExistingCast(response.existingCastId);
        } else {
          toast({
            title: isEditing ? "Update failed" : "Cast already shared",
            description: isEditing 
              ? "Failed to update your cast. Please try again." 
              : "You have already shared this video before.",
            variant: "destructive",
          });
        }
      } finally {
        setIsSubmitting(false);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: isEditing 
          ? "Failed to update your cast. Please try again."
          : "Failed to share your cast. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {user?.isAdmin && (
          <FormField
            control={form.control}
            name="creatorId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Creator</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        role="combobox"
                        className={cn(
                          "w-full justify-between",
                          !field.value && "text-muted-foreground",
                        )}
                      >
                        {field.value ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage
                                src={
                                  creators?.find(
                                    (creator) =>
                                      creator.id === parseInt(field.value),
                                  )?.avatarUrl || undefined
                                }
                              />
                              <AvatarFallback>
                                {
                                  creators?.find(
                                    (creator) =>
                                      creator.id === parseInt(field.value),
                                  )?.creator_channel_name[0]
                                }
                              </AvatarFallback>
                            </Avatar>
                            {
                              creators?.find(
                                (creator) =>
                                  creator.id === parseInt(field.value),
                              )?.creator_channel_name
                            }
                          </div>
                        ) : (
                          "Select creator..."
                        )}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] p-0">
                    <Command>
                      <CommandInput placeholder="Search creator..." />
                      <CommandEmpty>No creator found.</CommandEmpty>
                      <CommandGroup>
                        {creators?.map((creator) => (
                          <CommandItem
                            value={creator.creator_channel_name}
                            key={creator.id}
                            onSelect={() => {
                              form.setValue("creatorId", String(creator.id));
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                parseInt(field.value) === creator.id
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            <div className="flex items-center gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarImage
                                  src={creator.avatarUrl || undefined}
                                />
                                <AvatarFallback>
                                  {creator.creator_channel_name[0]}
                                </AvatarFallback>
                              </Avatar>
                              {creator.creator_channel_name}
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </Command>
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <FormField
          control={form.control}
          name="title"
          rules={{
            required: "Title is required",
            minLength: {
              value: 3,
              message: "Title must be at least 3 characters long"
            },
            maxLength: {
              value: 100,
              message: "Title must be less than 100 characters"
            }
          }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input
                  placeholder="Give your cast a catchy title..."
                  {...field}
                  className="text-lg"
                />
              </FormControl>
              <FormDescription>
                Make it descriptive and engaging
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="url"
          rules={{
            required: "Video URL is required",
            pattern: {
              value: /^https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|tiktok\.com\/@[\w.-]+\/video\/|vm\.tiktok\.com\/)/,
              message: "Please enter a valid YouTube or TikTok URL"
            }
          }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Video URL</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    placeholder="Paste your YouTube or TikTok URL..."
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      handleVideoUrlChange(e.target.value);
                    }}
                    className="pr-10"
                  />
                  <div className="absolute right-3 top-2.5 text-muted-foreground">
                    {isFetchingVideo ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : field.value ? (
                      videoType === "youtube" ? (
                        <Youtube className="h-5 w-5" />
                      ) : videoType === "tiktok" ? (
                        <SiTiktok className="h-5 w-5" />
                      ) : (
                        <Video className="h-5 w-5" />
                      )
                    ) : null}
                  </div>
                </div>
              </FormControl>
              <FormDescription>
                Paste a YouTube or TikTok URL to automatically fill in the
                details
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {videoMetadata && (
          <Card className="p-4 bg-muted/50">
            <div className="flex gap-4">
              <div className="relative w-40 h-24 rounded-md overflow-hidden">
                <img
                  src={videoMetadata.thumbnailUrl}
                  alt="Video thumbnail"
                  className="object-cover w-full h-full"
                />
              </div>
              <div className="flex-1">
                <h3 className="font-medium">{videoMetadata.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                  {videoMetadata.description}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Add secondary URL input field here */}
        <FormField
          control={form.control}
          name="secondaryUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Secondary Video URL (Optional)</FormLabel>
              <FormControl>
                <Input
                  placeholder="Paste secondary YouTube or TikTok URL..."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="thumbnailUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cover Photo</FormLabel>
              <Tabs defaultValue="url" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="url" className="flex items-center gap-2">
                    <Link className="h-4 w-4" />
                    URL
                  </TabsTrigger>
                  <TabsTrigger
                    value="upload"
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Upload
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="url">
                  <FormControl>
                    <Input
                      placeholder="Paste an image URL..."
                      onChange={(e) => handleThumbnailChange(e.target.value)}
                      value={field.value || ""}
                      disabled={!!thumbnailFile}
                    />
                  </FormControl>
                </TabsContent>
                <TabsContent value="upload">
                  <FormControl>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailUpload}
                      className="cursor-pointer"
                    />
                  </FormControl>
                </TabsContent>
              </Tabs>
              {thumbnailPreview && (
                <div className="relative w-full max-w-sm">
                  <div className="relative aspect-video rounded-md overflow-hidden border border-border">
                    <img
                      src={thumbnailPreview}
                      alt="Cover preview"
                      className="object-cover w-full h-full"
                      onError={() => setThumbnailPreview("")}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setThumbnailPreview("");
                        setThumbnailFile(null);
                        field.onChange("");
                      }}
                      className="absolute top-2 right-2 p-1 bg-background/80 rounded-full hover:bg-background"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
              <FormDescription>
                Add a cover photo for your cast - either paste a URL or upload
                an image
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value?.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select fishing category">
                      {field.value &&
                        categories?.find(
                          (c) => c.id.toString() === field.value,
                        ) && (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage
                                src={
                                  categories.find(
                                    (c) => c.id.toString() === field.value,
                                  )?.imageUrl
                                }
                                alt="Category icon"
                              />
                              <AvatarFallback>🎣</AvatarFallback>
                            </Avatar>
                            <span>
                              {
                                categories.find(
                                  (c) => c.id.toString() === field.value,
                                )?.name
                              }
                            </span>
                          </div>
                        )}
                    </SelectValue>
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories?.map((category) => (
                    <SelectItem
                      key={category.id}
                      value={category.id.toString()}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={category.imageUrl}
                            alt={category.name}
                          />
                          <AvatarFallback>🎣</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span>{category.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {category.description}
                          </span>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                Choose the most relevant category for your content
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormItem>
          <FormLabel>Tags</FormLabel>
          <FormControl>
            <div className="space-y-2">
              <Input
                placeholder="Add up to 5 tags (press Enter after each tag)..."
                onKeyDown={handleTagInput}
                disabled={tags.length >= 5}
              />
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm flex items-center gap-2 animate-in fade-in"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="hover:text-destructive focus:outline-none"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </FormControl>
          <FormDescription>
            Add relevant tags to help others discover your content
          </FormDescription>
        </FormItem>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Describe your fishing experience, techniques used, location details..."
                  className="min-h-[120px]"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Share the details that make your cast unique and helpful
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          disabled={isLoading || isSubmitting || isUploadingThumbnail} // Disable button during submission or upload
          className="w-full"
        >
          {isUploadingThumbnail ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Uploading image...
            </>
          ) : isLoading || isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {isEditing ? "Updating..." : "Sharing..."}
            </>
          ) : (
            <>
              <Video className="mr-2 h-4 w-4" />
              {isEditing ? "Update Cast" : "Share Cast"}
            </>
          )}
        </Button>
      </form>
    </Form>
  );
}