import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Plus,
  Search,
  Pencil,
  Upload,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

import { useQueryClient } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import { format } from "date-fns";
import type { Creator } from "@db/schema";
import { SiYoutube, SiTiktok, SiInstagram, SiFacebook } from "react-icons/si";
import { BsTwitterX } from "react-icons/bs";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";

type User = {
  id: number;
  username: string;
  email: string;
};

// Update the Creator type to include owner information
type ExtendedCreator = Creator & {
  owner?: {
    id: number;
    username: string;
  } | null;
};

function TransferOwnershipDialog({
  creator,
  open,
  onOpenChange,
}: {
  creator: Creator;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [selected, setSelected] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const [comboboxOpen, setComboboxOpen] = useState(false);

  useEffect(() => {
    if (open) {
      fetch("/api/admin/users")
        .then((res) => res.json())
        .then((data) => setUsers(data.users))
        .catch(console.error);
    }
  }, [open]);

  const handleTransfer = async () => {
    if (!selected) return;

    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/creators/${creator.id}/transfer-ownership`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newOwnerId: selected.id }),
        },
      );

      if (!response.ok) throw new Error(await response.text());

      await queryClient.invalidateQueries({
        queryKey: ["/api/admin/creators"],
      });
      toast({
        title: "Success",
        description: "Creator ownership transferred successfully",
      });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer Creator Ownership</DialogTitle>
          <DialogDescription>
            Select a new owner for {creator.creator_channel_name}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col space-y-4">
          <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={open}
                className="justify-between"
              >
                {selected ? selected.username : "Select user..."}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
              <Command>
                <CommandInput placeholder="Search users..." />
                <CommandEmpty>No users found.</CommandEmpty>
                <CommandGroup>
                  {users.map((user) => (
                    <CommandItem
                      key={user.id}
                      onSelect={() => {
                        setSelected(user);
                        setComboboxOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selected?.id === user.id
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                      {user.username}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleTransfer} disabled={!selected || loading}>
            {loading ? "Transferring..." : "Transfer Ownership"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import AdminCreatorEditModal from "./creator-edit-modal";

export default function CreatorManagement() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState("10");
  const [sortField, setSortField] = useState("creator_channel_name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const [selectedCreator, setSelectedCreator] = useState<Creator | null>(null);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [selectedCreatorForTransfer, setSelectedCreatorForTransfer] =
    useState<Creator | null>(null);

  // Update the query section with comprehensive debugging
  const { data, isLoading, error } = useQuery<{
    creators: ExtendedCreator[];
    total: number;
  }>({
    queryKey: [
      "/api/admin/creators",
      { search, page, perPage, sortField, sortOrder },
    ],
    queryFn: async () => {
      console.log("🔍 CREATOR DEBUG: Starting API call...");
      
      const params = new URLSearchParams({
        search,
        page: page.toString(),
        perPage,
        sortField,
        sortOrder,
      });
      
      console.log("🔍 CREATOR DEBUG: Query params:", Object.fromEntries(params));
      
      // Get the JWT token from localStorage
      const token = localStorage.getItem('token');
      console.log("🔍 CREATOR DEBUG: Token exists:", !!token);
      console.log("🔍 CREATOR DEBUG: Token preview:", token ? token.substring(0, 20) + "..." : "None");
      
      if (!token) {
        console.error("🚨 CREATOR DEBUG: No token found!");
        throw new Error("Authentication required - please log in again");
      }
      
      const url = `/api/admin/creators?${params}`;
      console.log("🔍 CREATOR DEBUG: Full URL:", url);
      console.log("🔍 CREATOR DEBUG: Will load from: /api/admin/creators");
      
      const requestOptions = {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      };
      
      console.log("🔍 CREATOR DEBUG: Request headers:", requestOptions.headers);
      
      try {
        console.log("🔍 CREATOR DEBUG: Making fetch request...");
        const response = await fetch(url, requestOptions);
        
        console.log("🔍 CREATOR DEBUG: Response status:", response.status);
        console.log("🔍 CREATOR DEBUG: Response ok:", response.ok);
        console.log("🔍 CREATOR DEBUG: Response headers received");
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("🚨 CREATOR DEBUG: Response error:", errorText);
          
          if (response.status === 403) {
            console.error("🚨 CREATOR DEBUG: 403 Forbidden - Access denied");
            throw new Error("Access denied - admin privileges required");
          }
          if (response.status === 401) {
            console.error("🚨 CREATOR DEBUG: 401 Unauthorized - Token expired");
            throw new Error("Authentication expired - please log in again");
          }
          console.error("🚨 CREATOR DEBUG: HTTP Error:", response.status);
          throw new Error(`Failed to fetch creators: ${response.status} - ${errorText}`);
        }
        
        console.log("🔍 CREATOR DEBUG: Parsing JSON response...");
        const data = await response.json();
        
        console.log("🔍 CREATOR DEBUG: Raw response data:", data);
        console.log("🔍 CREATOR DEBUG: Creators array:", data.creators);
        console.log("🔍 CREATOR DEBUG: Total count:", data.total);
        console.log("✅ CREATOR DEBUG: Successfully loaded creators:", data.creators?.length || 0, "total:", data.total);
        
        return data;
      } catch (fetchError) {
        console.error("🚨 CREATOR DEBUG: Fetch error:", fetchError);
        throw fetchError;
      }
    },
  });

  const totalPages = data ? Math.ceil(data.total / Number(perPage)) : 0;

  const handleCreatorSelect = (creator: Creator) => {
    setSelectedCreator(creator);
  };

  useEffect(() => {
    //Simulate fetching creators with sorting and filtering. Replace this with actual API call.
    const fetchCreators = async () => {
      try {
        const response = await fetch(
          `/api/admin/creators?search=${search}&page=${page}&perPage=${perPage}&sortField=${sortField}&sortOrder=${sortOrder}`,
        );
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const creatorsData = await response.json();
        //console.log("Fetched creators:", creatorsData);
      } catch (error) {
        console.error("Error fetching creators:", error);
      }
    };
    fetchCreators();
  }, [search, page, perPage, sortField, sortOrder]);

  // Add error handling in the render
  if (error) {
    console.error("Error loading creators:", error);
    return (
      <div className="p-4 text-red-500">
        Error loading creators: {error.message}
      </div>
    );
  }

  // Update the loading state to show more detail
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8 space-y-4">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
        <div className="text-sm text-muted-foreground">Loading creators...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search creators..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 w-[250px]"
            />
          </div>
          <Select
            value={perPage}
            onValueChange={(value) => {
              setPerPage(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[110px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10 per page</SelectItem>
              <SelectItem value="25">25 per page</SelectItem>
              <SelectItem value="50">50 per page</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Creator
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Creator</DialogTitle>
              <DialogDescription>
                Create a new creator profile. Fill in the details below.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const data = {
                  creator_channel_name: formData.get("creator_channel_name"),
                  creator_channel_description: formData.get(
                    "creator_channel_description",
                  ),
                  avatarUrl: formData.get("avatarUrl"),
                  creator_channel_youtube: formData.get(
                    "creator_channel_youtube",
                  ),
                  creator_channel_tiktok: formData.get(
                    "creator_channel_tiktok",
                  ),
                  creator_channel_instagram: formData.get(
                    "creator_channel_instagram",
                  ),
                  creator_channel_facebook: formData.get(
                    "creator_channel_facebook",
                  ),
                  creator_channel_x: formData.get("creator_channel_x"),
                  creator_type: formData.get("creator_type"), // Added creator_type
                };

                try {
                  const response = await fetch("/api/admin/creators", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify(data),
                  });

                  if (!response.ok) {
                    const errorText = await response.text();
                    console.error("Failed to create creator:", errorText);
                    throw new Error(errorText);
                  }

                  const result = await response.json();
                  console.log("Creator created:", result);

                  await queryClient.invalidateQueries({
                    queryKey: ["/api/admin/creators"],
                  });

                  toast({
                    title: "Success",
                    description: "Creator added successfully",
                  });

                  if (e.target instanceof HTMLFormElement) {
                    e.target.reset();
                  }
                  setOpen(false);
                } catch (error: any) {
                  toast({
                    title: "Error",
                    description: error.message,
                    variant: "destructive",
                  });
                }
              }}
              className="space-y-4"
            >
              <div className="grid gap-4">
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="creator_channel_name">Channel Name</Label>
                  <Input
                    id="creator_channel_name"
                    name="creator_channel_name"
                    required
                  />
                </div>
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="avatarUrl">Avatar</Label>
                  <Tabs defaultValue="url" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger
                        value="url"
                        className="flex items-center gap-2"
                      >
                        <ExternalLink className="h-4 w-4" />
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
                      <Input
                        id="avatarUrl"
                        name="avatarUrl"
                        placeholder="Paste an image URL..."
                        type="url"
                      />
                    </TabsContent>
                    <TabsContent value="upload">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          if (!file.type.startsWith("image/")) {
                            toast({
                              title: "Invalid file type",
                              description: "Please upload an image file",
                              variant: "destructive",
                            });
                            return;
                          }

                          if (file.size > 5 * 1024 * 1024) {
                            toast({
                              title: "File too large",
                              description:
                                "Please upload an image smaller than 5MB",
                              variant: "destructive",
                            });
                            return;
                          }

                          const formData = new FormData();
                          formData.append("avatar", file);

                          try {
                            const response = await fetch(
                              "/api/upload-avatar",
                              {
                                method: "POST",
                                body: formData,
                              },
                            );

                            if (!response.ok)
                              throw new Error("Failed to upload avatar");

                            const { url } = await response.json();
                            const avatarInput = document.querySelector(
                              'input[name="avatarUrl"]',
                            ) as HTMLInputElement;
                            if (avatarInput) avatarInput.value = url;
                          } catch (error: any) {
                            toast({
                              title: "Error",
                              description: error.message,
                              variant: "destructive",
                            });
                          }
                        }}
                      />
                    </TabsContent>
                  </Tabs>
                </div>
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="creator_channel_description">
                    Description
                  </Label>
                  <Textarea
                    id="creator_channel_description"
                    name="creator_channel_description"
                  />
                </div>
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="creator_type">Category</Label>
                  <Select name="creator_type">
                    <SelectTrigger>
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gaming">Gaming</SelectItem>
                      <SelectItem value="beauty">Beauty</SelectItem>
                      <SelectItem value="food">Food</SelectItem>
                      <SelectItem value="mixed">Mixed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="creator_channel_youtube">YouTube URL</Label>
                    <Input
                      id="creator_channel_youtube"
                      name="creator_channel_youtube"
                      type="url"
                    />
                  </div>
                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="creator_channel_tiktok">TikTok URL</Label>
                    <Input
                      id="creator_channel_tiktok"
                      name="creator_channel_tiktok"
                      type="url"
                    />
                  </div>
                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="creator_channel_instagram">
                      Instagram URL
                    </Label>
                    <Input
                      id="creator_channel_instagram"
                      name="creator_channel_instagram"
                      type="url"
                    />
                  </div>
                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="creator_channel_facebook">
                      Facebook URL
                    </Label>
                    <Input
                      id="creator_channel_facebook"
                      name="creator_channel_facebook"
                      type="url"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Create Creator</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead
                className="cursor-pointer"
                onClick={() => {
                  if (sortField === "creator_channel_name") {
                    setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                  } else {
                    setSortField("creator_channel_name");
                    setSortOrder("asc");
                  }
                }}
              >
                Name{" "}
                {sortField === "creator_channel_name" &&
                  (sortOrder === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead>Owner</TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => {
                  if (sortField === "creator_type") {
                    setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                  } else {
                    setSortField("creator_type");
                    setSortOrder("asc");
                  }
                }}
              >
                Category{" "}
                {sortField === "creator_type" &&
                  (sortOrder === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Social Links</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.creators.map((creator) => (
              <TableRow key={creator.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={creator.avatarUrl || undefined} />
                      <AvatarFallback>
                        {creator.creator_channel_name[0]?.toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <span>{creator.creator_channel_name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {creator.userId && (
                    <div className="text-xs space-y-1">
                      <div>Owner ID: {creator.userId}</div>
                      <div>Username: {creator.owner?.username || 'No username'}</div>
                      <div className="text-muted-foreground">
                        Debug: {JSON.stringify({ owner: creator.owner, userId: creator.userId }, null, 2)}
                      </div>
                    </div>
                  )}
                  {!creator.userId && (
                    <span className="text-muted-foreground">Unclaimed</span>
                  )}
                </TableCell>
                <TableCell className="capitalize">
                  {creator.creator_type || "mixed"}
                </TableCell>
                <TableCell>{creator.creator_channel_description}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {creator.creator_channel_youtube && (
                      <a
                        href={creator.creator_channel_youtube}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-red-600 hover:text-red-700"
                      >
                        <SiYoutube className="h-5 w-5" />
                      </a>
                    )}
                    {creator.creator_channel_tiktok && (
                      <a
                        href={creator.creator_channel_tiktok}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-black hover:text-gray-800"
                      >
                        <SiTiktok className="h-5 w-5" />
                      </a>
                    )}
                    {creator.creator_channel_instagram && (
                      <a
                        href={creator.creator_channel_instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-pink-600 hover:text-pink-700"
                      >
                        <SiInstagram className="h-5 w-5" />
                      </a>
                    )}
                    {creator.creator_channel_facebook && (
                      <a
                        href={creator.creator_channel_facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <SiFacebook className="h-5 w-5" />
                      </a>
                    )}
                    {creator.creator_channel_x && (
                      <a
                        href={creator.creator_channel_x}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-800 hover:text-gray-900"
                      >
                        <BsTwitterX className="h-5 w-5" />
                      </a>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setSelectedCreator(creator);
                        setEditModalOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" asChild>
                      <a
                        href={`/creator/${creator.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-700 hover:bg-red-100"
                      onClick={async (e) => {
                        e.preventDefault();
                        if (
                          confirm(
                            "Are you sure you want to delete this creator?",
                          )
                        ) {
                          try {
                            const response = await fetch(
                              `/api/admin/creators/${creator.id}`,
                              {
                                method: "DELETE",
                              },
                            );

                            if (!response.ok)
                              throw new Error("Failed to delete creator");

                            await queryClient.invalidateQueries({
                              queryKey: ["/api/admin/creators"],
                              exact: false,
                              refetchType: "all",
                            });
                            await queryClient.resetQueries({
                              queryKey: ["/api/admin/creators"],
                              exact: false,
                            });

                            toast({
                              title: "Success",
                              description: "Creator deleted successfully",
                            });
                          } catch (error: any) {
                            toast({
                              title: "Error",
                              description: error.message,
                              variant: "destructive",
                            });
                          }
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setSelectedCreatorForTransfer(creator);
                        setTransferDialogOpen(true);
                      }}
                    >
                      <UserPlus className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <div className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </div>
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}
      {selectedCreatorForTransfer && (
        <TransferOwnershipDialog
          creator={selectedCreatorForTransfer}
          open={transferDialogOpen}
          onOpenChange={(open) => {
            setTransferDialogOpen(open);
            if (!open) setSelectedCreatorForTransfer(null);
          }}
        />
      )}
      {selectedCreator && (
        <AdminCreatorEditModal
          creator={selectedCreator}
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
        />
      )}
    </div>
  );
}