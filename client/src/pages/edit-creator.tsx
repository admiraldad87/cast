import { useProfile } from "@/hooks/use-profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUser } from "@/hooks/use-user";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEffect, useState } from "react";
import { Link, Upload } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Creator } from "@db/schema";
import { queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function EditCreatorPage() {
  const { profile, isLoading, updateProfile } = useProfile();
  const { toast } = useToast();
  const { user } = useUser();
  const params = new URLSearchParams(window.location.search);
  const creatorId = params.get("id");
  const [userCreators, setUserCreators] = useState<Creator[]>([]);
  const [loadingCreators, setLoadingCreators] = useState(true);

  // Fetch all creators where user is owner
  useEffect(() => {
    if (user) {
      fetch('/api/creators')
        .then(res => res.json())
        .then(data => {
          const ownedCreators = data.filter((c: Creator) => c.owner_id === user.id);
          setUserCreators(ownedCreators);
          setLoadingCreators(false);
        })
        .catch(error => {
          console.error('Error fetching creators:', error);
          setLoadingCreators(false);
        });
    }
  }, [user]);

  const [creators, setCreators] = useState<Creator[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (user?.isAdmin && !creatorId) {
      fetch("/api/admin/creators")
        .then((res) => res.json())
        .then((data) => setCreators(data.creators))
        .catch(console.error);
    }
  }, [user, creatorId]);

  const filteredCreators = creators.filter((creator) =>
    creator.creator_channel_name.toLowerCase().includes(search.toLowerCase()),
  );

  if (user?.isAdmin && !creatorId) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search creators..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <div className="grid gap-4">
          {filteredCreators.map((creator) => (
            <Card
              key={creator.id}
              className="cursor-pointer hover:bg-accent/50"
              onClick={() =>
                (window.location.href = `/edit-creator?id=${creator.id}`)
              }
            >
              <CardContent className="flex items-center gap-4 p-4">
                <Avatar>
                  <AvatarImage src={creator.avatarUrl || undefined} />
                  <AvatarFallback>
                    {creator.creator_channel_name[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">
                    {creator.creator_channel_name}
                  </div>
                  {creator.creator_channel_description && (
                    <div className="text-sm text-muted-foreground">
                      {creator.creator_channel_description}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Redirect logic
  useEffect(() => {
    if (!isLoading) {
      // Case 1: No creator ID in URL but user has a profile - load their profile
      if (!creatorId && profile) {
        window.history.replaceState(null, "", `?id=${profile.id}`);
      }

      // Case 2: Creator ID in URL but doesn't match user's profile and user is not admin
      if (
        creatorId &&
        profile &&
        profile.id.toString() !== creatorId &&
        !user?.isAdmin
      ) {
        if (profile) {
          window.location.href = `/edit-creator?id=${profile.id}`;
        } else {
          window.location.href = "/";
        }
      }

      // Case 3: No profile and trying to edit someone else's profile
      if (creatorId && !profile && !user?.isAdmin) {
        toast({
          title: "Access Denied",
          description: "You need to create your profile first",
          variant: "destructive",
        });
        window.location.href = "/edit-creator";
      }
    }
  }, [isLoading, profile, creatorId, user]);

  // form logic
  const form = useForm<Partial<Creator>>();

  // Fetch creator data if editing as admin
  const { data: creatorData } = useQuery<Creator>({
    queryKey: [`/api/creators/${creatorId}`],
    enabled: !!creatorId && user?.isAdmin,
  });
  // Fetch creator data if editing as user

  useEffect(() => {
    // Use creatorData if admin is editing, otherwise use profile
    const dataToUse = user?.isAdmin ? creatorData : profile;

    if (dataToUse) {
      form.reset({
        creator_channel_name: dataToUse.creator_channel_name,
        creator_channel_description: dataToUse.creator_channel_description,
        avatarUrl: dataToUse.avatarUrl,
        creator_channel_youtube: dataToUse.creator_channel_youtube,
        creator_channel_tiktok: dataToUse.creator_channel_tiktok,
        creator_channel_instagram: dataToUse.creator_channel_instagram,
        creator_channel_facebook: dataToUse.creator_channel_facebook,
        creator_channel_x: dataToUse.creator_channel_x,
      });
    }
  }, [profile, creatorData, form, user?.isAdmin]);

  async function onSubmit(data: Partial<Creator>) {
    try {
      if (user?.isAdmin && creatorId) {
        // Admin updating other creator
        const response = await fetch(`/api/admin/creators/${creatorId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!response.ok) throw new Error(await response.text());

        queryClient.invalidateQueries({
          queryKey: [`/api/creators/${creatorId}`],
        });
      } else {
        // User updating own profile
        await updateProfile(data);
      }

      toast({
        title: "Success",
        description: "Creator profile has been updated.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  }

  if (isLoading || loadingCreators) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  // Show creator selection if no ID is selected
  if (!creatorId && userCreators.length > 0) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <h2 className="text-2xl font-bold mb-4">Select Creator Profile to Edit</h2>
        <div className="grid gap-4">
          {userCreators.map((creator) => (
            <Card
              key={creator.id}
              className="cursor-pointer hover:bg-accent/50"
              onClick={() => window.location.href = `/edit-creator?id=${creator.id}`}
            >
              <CardContent className="flex items-center gap-4 p-4">
                <Avatar>
                  <AvatarImage src={creator.avatarUrl || undefined} />
                  <AvatarFallback>
                    {creator.creator_channel_name[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">
                    {creator.creator_channel_name}
                  </div>
                  {creator.creator_channel_description && (
                    <div className="text-sm text-muted-foreground">
                      {creator.creator_channel_description}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Edit Creator Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="creator_channel_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Channel Name</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="avatarUrl"
                rules={{
                  pattern: {
                    value: /^(https?:\/\/|\/uploads\/)/,
                    message: "Please enter a valid URL or upload an image",
                  },
                }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Logo</FormLabel>
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        {field.value && (
                          <div className="relative w-24 h-24">
                            <img
                              src={field.value}
                              alt="Logo preview"
                              className="w-full h-full object-cover rounded-lg"
                              onError={(e) => {
                                e.currentTarget.src =
                                  "https://via.placeholder.com/150?text=Invalid+URL";
                              }}
                            />
                          </div>
                        )}
                      </div>
                      <Tabs defaultValue="url" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                          <TabsTrigger
                            value="url"
                            className="flex items-center gap-2"
                          >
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
                              {...field}
                              type="url"
                              placeholder="Paste logo URL..."
                              value={field.value || ""}
                            />
                          </FormControl>
                        </TabsContent>
                        <TabsContent value="upload">
                          <div>
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const formData = new FormData();
                                formData.append("avatar", file);
                                try {
                                  const response = await fetch(
                                    `/api/upload-avatar${creatorId ? `?creatorId=${creatorId}` : ''}`,
                                    {
                                      method: "POST",
                                      body: formData,
                                    },
                                  );
                                  if (!response.ok)
                                    throw new Error("Upload failed");
                                  const { url } = await response.json();
                                  field.onChange(url);
                                } catch (error: any) {
                                  toast({
                                    title: "Error",
                                    description: error.message,
                                    variant: "destructive",
                                  });
                                }
                              }}
                            />
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="creator_channel_description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Channel Description</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Tell us about your channel..."
                        className="min-h-[100px]"
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="creator_channel_youtube"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>YouTube Channel</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="YouTube channel URL"
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="creator_channel_tiktok"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>TikTok Profile</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="TikTok profile URL"
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="creator_channel_instagram"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instagram Profile</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Instagram profile URL"
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="creator_channel_facebook"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Facebook Page</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Facebook page URL"
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="creator_channel_x"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>X (Twitter) Profile</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="X profile URL"
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}