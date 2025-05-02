import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useLocation, useParams } from "wouter";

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
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { BlockEditor } from "@/components/cms/BlockEditor";
import { Block, PageData } from "@/components/cms/types";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, {
      message: "Slug can only contain lowercase letters, numbers, and hyphens",
    }),
  description: z.string().optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  isActive: z.boolean().default(true),

  // SEO metadata fields
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  metaKeywords: z.string().optional(),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
  ogImage: z.string().optional(),
  twitterTitle: z.string().optional(),
  twitterDescription: z.string().optional(),
  twitterImage: z.string().optional(),
  canonicalUrl: z.string().optional(),

  // Permission fields
  adminAccess: z.boolean().default(true),
  creatorAccess: z.boolean().default(false),
  userAccess: z.boolean().default(false),
  guestAccess: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

interface PageEditorProps {
  editId?: string;
}

export default function PageEditorPage({ editId }: PageEditorProps = {}) {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [activeTab, setActiveTab] = useState("content");
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Get ID either from passed prop or from useParams hook
  const urlParams = useParams();
  const pageId = editId || urlParams?.id;
  const isEditMode = !!pageId;
  
  console.log("Edit ID from props:", editId);
  console.log("URL params:", urlParams);
  console.log("Final page ID:", pageId);

  // Fetch existing page data if in edit mode
  const { data: pageData, isLoading: isLoadingPage, error: pageLoadError } = useQuery<PageData>({
    queryKey: [`/api/cms/${pageId}`],
    queryFn: async () => {
      if (!pageId) return null;
      console.log("Fetching page data for ID:", pageId);
      try {
        const response = await fetch(`/api/cms/${pageId}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch page data: ${response.status} ${response.statusText}`);
        }
        const data = await response.json();
        console.log("Received page data:", data);
        return data;
      } catch (error) {
        console.error("Error fetching page data:", error);
        throw error;
      }
    },
    enabled: isEditMode,
  });
  
  // Debug output
  console.log("Edit mode:", isEditMode);
  console.log("Page ID:", pageId);
  console.log("Page data:", pageData);
  console.log("Loading:", isLoadingPage);
  console.log("Error:", pageLoadError);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      slug: "",
      description: "",
      status: "draft",
      isActive: true,
      adminAccess: true,
      creatorAccess: false,
      userAccess: false,
      guestAccess: false,
    },
  });

  // Populate form with existing page data when fetched
  useEffect(() => {
    if (pageData && isEditMode) {
      // Set form fields
      form.reset({
        title: pageData.title || "",
        slug: pageData.slug || "",
        description: pageData.description || "",
        status: pageData.status as "draft" | "published" | "archived",
        isActive: pageData.isActive || true,
        
        // SEO fields
        metaTitle: pageData.metadata?.metaTitle || "",
        metaDescription: pageData.metadata?.metaDescription || "",
        metaKeywords: pageData.metadata?.metaKeywords || "",
        ogTitle: pageData.metadata?.ogTitle || "",
        ogDescription: pageData.metadata?.ogDescription || "",
        ogImage: pageData.metadata?.ogImage || "",
        twitterTitle: pageData.metadata?.twitterTitle || "",
        twitterDescription: pageData.metadata?.twitterDescription || "",
        twitterImage: pageData.metadata?.twitterImage || "",
        canonicalUrl: pageData.metadata?.canonicalUrl || "",
        
        // Permission fields
        adminAccess: pageData.permissions?.adminAccess || true,
        creatorAccess: pageData.permissions?.creatorAccess || false,
        userAccess: pageData.permissions?.userAccess || false,
        guestAccess: pageData.permissions?.guestAccess || false,
      });
      
      // Set blocks
      if (pageData.pageBlocks && Array.isArray(pageData.pageBlocks)) {
        setBlocks(pageData.pageBlocks);
      }
    }
  }, [pageData, isEditMode, form]);

  // Create or update mutation
  const saveMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const formattedData = {
        title: data.title,
        slug: data.slug,
        description: data.description || "",
        status: data.status,
        isActive: data.isActive,
        pageBlocks: blocks,
        permissions: {
          adminAccess: data.adminAccess,
          creatorAccess: data.creatorAccess,
          userAccess: data.userAccess,
          guestAccess: data.guestAccess,
        },
        metadata: {
          metaTitle: data.metaTitle || "",
          metaDescription: data.metaDescription || "",
          metaKeywords: data.metaKeywords || "",
          ogTitle: data.ogTitle || "",
          ogDescription: data.ogDescription || "",
          ogImage: data.ogImage || "",
          twitterTitle: data.twitterTitle || "",
          twitterDescription: data.twitterDescription || "",
          twitterImage: data.twitterImage || "",
          canonicalUrl: data.canonicalUrl || "",
        },
      };

      console.log("Saving page with data:", JSON.stringify(formattedData, null, 2));
      console.log("Is edit mode:", isEditMode);
      console.log("Page ID:", pageId);

      try {
        let response;
        if (isEditMode) {
          // Update existing page
          const url = `/api/cms/${pageId}`;
          console.log("Updating page at URL:", url);
          response = await fetch(url, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(formattedData),
          });
        } else {
          // Create new page
          console.log("Creating new page");
          response = await fetch("/api/cms", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(formattedData),
          });
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`API request failed: ${response.status} ${response.statusText} - ${errorText}`);
        }

        return await response.json();
      } catch (error) {
        console.error("Error saving page:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms"] });
      if (isEditMode) {
        queryClient.invalidateQueries({ queryKey: [`/api/cms/${pageId}`] });
      }
      
      toast({
        title: isEditMode ? "Page updated" : "Page created",
        description: isEditMode 
          ? "The page has been updated successfully" 
          : "The page has been created successfully",
      });
      setLocation("/admin/pages");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to ${isEditMode ? 'update' : 'create'} page: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormValues) => {
    saveMutation.mutate(data);
  };

  const handleGenerateSlug = () => {
    const title = form.getValues("title");
    if (!title) return;

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
    
    form.setValue("slug", slug);
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  // Show loading state when fetching page data
  if (isEditMode && isLoadingPage) {
    return (
      <div className="container max-w-7xl py-6">
        <div className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading page data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-7xl py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">
          {isEditMode ? 'Edit Page' : 'Create New Page'}
        </h1>
        <Button 
          variant="outline" 
          onClick={() => setLocation('/admin/pages')}
        >
          Cancel
        </Button>
      </div>

      <Form {...form}>
        <form 
          onSubmit={(e) => {
            // Get the element that triggered the submit
            const target = e.target as HTMLFormElement;
            const submitBtn = target.querySelector('button[name="submitButton"]');
            
            // Check if the active element is the submit button
            const isSubmitButtonClick = document.activeElement === submitBtn;
            
            // If it's from the submit button, process the form normally
            if (isSubmitButtonClick) {
              form.handleSubmit(onSubmit)(e);
            } else {
              // If it's not from the submit button, prevent form submission
              e.preventDefault();
            }
          }} 
          className="space-y-8"
        >
          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList className="mb-6">
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="seo">SEO</TabsTrigger>
              <TabsTrigger value="permissions">Permissions</TabsTrigger>
              <TabsTrigger value="publishing">Publishing</TabsTrigger>
            </TabsList>

            <TabsContent value="content" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Page Details</CardTitle>
                  <CardDescription>
                    Enter the basic information for your page
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input placeholder="Page Title" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex items-end gap-2">
                    <FormField
                      control={form.control}
                      name="slug"
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormLabel>Slug</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="page-slug"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleGenerateSlug}
                      className="mb-0.5"
                    >
                      Generate from Title
                    </Button>
                  </div>

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="A brief description of the page"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Page Content</CardTitle>
                  <CardDescription>
                    Build your page content using the block editor
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <BlockEditor
                    blocks={blocks}
                    onChange={setBlocks}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="seo" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>SEO Settings</CardTitle>
                  <CardDescription>
                    Optimize your page for search engines
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="metaTitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meta Title</FormLabel>
                        <FormControl>
                          <Input placeholder="SEO Title" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="metaDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meta Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="A brief description for search engines"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="metaKeywords"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meta Keywords</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="keyword1, keyword2, keyword3"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="border-t pt-4 mt-4">
                    <h3 className="text-lg font-medium mb-4">
                      Open Graph Settings
                    </h3>

                    <FormField
                      control={form.control}
                      name="ogTitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>OG Title</FormLabel>
                          <FormControl>
                            <Input placeholder="Social Media Title" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="ogDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>OG Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Description for social media"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="ogImage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>OG Image URL</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="https://example.com/image.jpg"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="border-t pt-4 mt-4">
                    <h3 className="text-lg font-medium mb-4">
                      Twitter Card Settings
                    </h3>

                    <FormField
                      control={form.control}
                      name="twitterTitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Twitter Title</FormLabel>
                          <FormControl>
                            <Input placeholder="Twitter Title" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="twitterDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Twitter Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Description for Twitter"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="twitterImage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Twitter Image URL</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="https://example.com/image.jpg"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="border-t pt-4 mt-4">
                    <FormField
                      control={form.control}
                      name="canonicalUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Canonical URL (optional)</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="https://example.com/canonical-page"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="permissions" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Page Permissions</CardTitle>
                  <CardDescription>
                    Control who can access this page
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="adminAccess"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Admin Access
                          </FormLabel>
                          <FormDescription>
                            Administrators can always access this page
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="creatorAccess"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Creator Access
                          </FormLabel>
                          <FormDescription>
                            Allow content creators to access this page
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="userAccess"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            User Access
                          </FormLabel>
                          <FormDescription>
                            Allow logged-in users to access this page
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="guestAccess"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Guest Access
                          </FormLabel>
                          <FormDescription>
                            Allow non-logged-in visitors to access this page
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="publishing" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Publishing Options</CardTitle>
                  <CardDescription>
                    Configure when and how your page is published
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="published">Published</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Active</FormLabel>
                          <FormDescription>
                            Disable to temporarily hide this page
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/admin/pages")}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="ml-2"
              name="submitButton" 
              value="true"
            >
              {saveMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {isEditMode ? 'Update Page' : 'Create Page'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}