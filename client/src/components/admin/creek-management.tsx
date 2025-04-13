import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Label } from "@/components/ui/label";
import { Plus, Edit, Trash2, ExternalLink, Upload, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Command,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";

interface TimeSeries {
  variable: {
    variableCode: Array<{ value: string }>;
  };
  values: Array<{
    value: Array<{ value: string }>;
  }>;
}

const formSchema = z.object({
  usgsUrl: z
    .string()
    .min(1, "USGS URL is required")
    .refine(
      (url) => url.includes("waterdata.usgs.gov/monitoring-location/"),
      "Invalid USGS water data URL",
    ),
  name: z.string(),
  description: z.string().optional(),
  active: z.boolean().default(true),
});

type Creek = {
  id: number;
  usgsId: string;
  name: string;
  description?: string;
  latitude?: string;
  longitude?: string;
  lastUpdated: string;
  active: boolean;
};

function useDebounce(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}


export default function CreekManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingCreek, setEditingCreek] = useState<Creek | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUpdatingCounties, setIsUpdatingCounties] = useState(false);
  const [countyUpdateResults, setCountyUpdateResults] = useState<{
    totalProcessed?: number;
    updatedCount?: number;
    failedCount?: number;
    results?: {
      updated: Array<{id: number, name: string, county: string}>;
      failed: Array<{id: number, name: string, reason: string}>;
    };
  } | null>(null);

  const debouncedSearchTerm = useDebounce(searchTerm, 1100);

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/admin/creeks", currentPage, itemsPerPage, debouncedSearchTerm],
    enabled: true,
    queryFn: async () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        perPage: itemsPerPage.toString(),
        search: debouncedSearchTerm
      });
      const response = await fetch(`/api/admin/creeks?${params}`);
      if (!response.ok) throw new Error("Failed to fetch creeks");
      return response.json();
    },
  });

  const creeks = data?.creeks || [];
  const totalPages = Math.ceil((data?.total || 0) / itemsPerPage);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      usgsUrl: "",
      name: "",
      description: "",
      active: true,
    },
  });

  const [previewData, setPreviewData] = useState<any>(null);
  const [siteInfo, setSiteInfo] = useState<any>(null);
  const usgsUrl = form.watch("usgsUrl");


  useEffect(() => {
    const fetchPreviewData = async () => {
      if (!usgsUrl || !usgsUrl.includes("waterdata.usgs.gov/monitoring-location/")) return;

      try {
        const usgsId = usgsUrl.match(/monitoring-location\/(\d+)/)?.[1];
        if (!usgsId) return;

        const response = await fetch(`https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00065,00060`);
        const data = await response.json();
        const timeSeries = data.value.timeSeries;
        const siteInfo = timeSeries[0]?.sourceInfo;

        if (siteInfo) {
          setSiteInfo(siteInfo);
          form.setValue('name', siteInfo.siteName);
          setPreviewData(data);
        }
      } catch (error) {
        console.error('Error fetching USGS data:', error);
      }
    };

    fetchPreviewData();
  }, [usgsUrl, form]);


  const bulkImportMutation = useMutation({
    mutationFn: async (fileData: { sites: string[] }) => {
      const response = await fetch('/api/admin/creeks/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fileData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to import creeks: ${errorText}`);
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creeks"] });
      toast({ 
        title: "Import Complete", 
        description: `Successfully imported ${data.success?.length || 0} creeks. Failed: ${data.failed?.length || 0}.`
      });
      setSelectedFile(null);
      setIsImporting(false);
    },
    onError: (error) => {
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
      setIsImporting(false);
    },
  });


  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setIsImporting(true);

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.sites || !Array.isArray(data.sites)) {
        throw new Error("Invalid file format. Expected JSON with 'sites' array.");
      }

      bulkImportMutation.mutate(data);
    } catch (error) {
      toast({
        title: "Error Processing File",
        description: error instanceof Error ? error.message : "Failed to process file",
        variant: "destructive",
      });
      setIsImporting(false);
    }
  };


  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const usgsId = values.usgsUrl.match(/monitoring-location\/(\d+)/)?.[1];
      if (!usgsId) throw new Error("Invalid USGS URL");

      const response = await fetch(`/api/admin/creeks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usgsUrl: values.usgsUrl }),
      });

      if (!response.ok) throw new Error("Failed to create creek");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creeks"] });
      toast({ title: "Creek created successfully" });
      setIsOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Failed to create creek",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      ...values
    }: z.infer<typeof formSchema> & { id: number }) => {
      const usgsId = values.usgsUrl.match(/monitoring-location\/(\d+)/)?.[1];
      if (!usgsId) throw new Error("Invalid USGS URL");

      const response = await fetch(`/api/admin/creeks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, usgsId }),
      });
      if (!response.ok) throw new Error("Failed to update creek");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creeks"] });
      toast({ title: "Creek updated successfully" });
      setIsOpen(false);
      setEditingCreek(null);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Failed to update creek",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/creeks/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete creek");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creeks"] });
      toast({ title: "Creek deleted successfully" });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete creek",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (error) {
    console.error('Creek fetch error:', error);
    return (
      <div className="text-red-500 p-4">
        Error loading creeks. Please try again.
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Creek Management</h2>
        <div className="flex gap-2">
          <div className="relative">
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
              id="creek-import"
              disabled={isImporting}
            />
            <label
              htmlFor="creek-import"
              className={`inline-flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                disabled:pointer-events-none disabled:opacity-50
                bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer`}
            >
              <Upload className="mr-2 h-4 w-4" />
              {isImporting ? "Importing..." : "Import Creeks"}
            </label>
          </div>
          
          <Button 
            onClick={() => {
              if (window.confirm("This will attempt to update all creeks without county information. Continue?")) {
                setIsUpdatingCounties(true);
                setCountyUpdateResults(null);
                
                // Call the API endpoint to update counties
                fetch('/api/admin/creeks/update-counties', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' }
                })
                .then(response => {
                  if (!response.ok) throw new Error('Failed to update creek counties');
                  return response.json();
                })
                .then(data => {
                  console.log("County update response:", data);
                  setCountyUpdateResults({
                    updatedCount: data.updatedCount,
                    failedCount: data.failedCount,
                    totalProcessed: data.totalProcessed || data.updatedCount + data.failedCount,
                    results: data.results || { updated: [], failed: [] }
                  });
                  
                  toast({ 
                    title: "County Update Complete", 
                    description: `Updated ${data.updatedCount} creeks. Failed: ${data.failedCount}.` 
                  });
                  
                  // Refresh the creek list
                  queryClient.invalidateQueries({ queryKey: ["/api/admin/creeks"] });
                })
                .catch(error => {
                  toast({
                    title: "County Update Failed",
                    description: error.message,
                    variant: "destructive",
                  });
                })
                .finally(() => {
                  setIsUpdatingCounties(false);
                });
              }
            }}
            className="bg-blue-500 hover:bg-blue-600"
            disabled={isUpdatingCounties}
          >
            {isUpdatingCounties ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin">⏳</div>
                Updating...
              </>
            ) : (
              <>
                <div className="mr-2 h-4 w-4">🌎</div>
                Update Counties
              </>
            )}
          </Button>

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Add Creek
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingCreek ? "Edit Creek" : "Add Creek"}
                </DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit((values) => {
                    if (editingCreek) {
                      updateMutation.mutate({ ...values, id: editingCreek.id });
                    } else {
                      createMutation.mutate(values);
                    }
                  })}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="usgsUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>USGS URL</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="https://waterdata.usgs.gov/monitoring-location/..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col space-y-1.5">
                      <Label>Gage Height</Label>
                      <Input 
                        value={previewData?.value?.timeSeries?.find((ts: TimeSeries) => 
                          ts.variable.variableCode[0].value === "00065"
                        )?.values[0]?.value[0]?.value || ''} 
                        disabled 
                      />
                    </div>
                    <div className="flex flex-col space-y-1.5">
                      <Label>Stream Flow (cfs)</Label>
                      <Input 
                        value={previewData?.value?.timeSeries?.find((ts: TimeSeries) => 
                          ts.variable.variableCode[0].value === "00060"
                        )?.values[0]?.value[0]?.value || ''} 
                        disabled 
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={showDebug}
                      onCheckedChange={(checked: boolean) => setShowDebug(checked)}
                      id="show-debug"
                    />
                    <label
                      htmlFor="show-debug"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Show USGS JSON Debug
                    </label>
                  </div>

                  {showDebug && previewData && (
                    <div className="mt-4 p-4 bg-muted rounded-lg">
                      <h3 className="font-semibold mb-2">USGS Data Preview:</h3>
                      <pre className="text-sm overflow-auto max-h-40">
                        {JSON.stringify(previewData, null, 2)}
                      </pre>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button type="submit">
                      {editingCreek ? "Update" : "Create"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search creeks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 w-[300px]"
            />
          </div>
          <Select
            value={String(itemsPerPage)}
            onValueChange={(value) => {
              setItemsPerPage(Number(value));
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Items per page" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="25">25 per page</SelectItem>
              <SelectItem value="50">50 per page</SelectItem>
              <SelectItem value="100">100 per page</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>USGS ID</TableHead>
            <TableHead>Last Updated</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {creeks.map((creek: Creek) => (
            <TableRow key={creek.id}>
              <TableCell>{creek.name}</TableCell>
              <TableCell>
                <a
                  href={`https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center hover:text-primary"
                >
                  {creek.usgsId}
                  <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </TableCell>
              <TableCell>
                {new Date(creek.lastUpdated).toLocaleString()}
              </TableCell>
              <TableCell>{creek.active ? "Active" : "Inactive"}</TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setEditingCreek(creek);
                    form.reset({
                      usgsUrl: `https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`,
                      name: creek.name,
                      description: creek.description,
                      active: creek.active,
                    });
                    setIsOpen(true);
                  }}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Are you sure you want to delete this creek?",
                      )
                    ) {
                      deleteMutation.mutate(creek.id);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {countyUpdateResults && (
        <div className="my-6 p-4 border rounded-lg bg-muted">
          <h3 className="text-lg font-semibold mb-2">County Update Results</h3>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-md">
              <p className="text-sm text-muted-foreground">Updated</p>
              <p className="text-2xl font-bold">{countyUpdateResults.updatedCount || 0}</p>
            </div>
            <div className="p-3 bg-red-100 dark:bg-red-900 rounded-md">
              <p className="text-sm text-muted-foreground">Failed</p>
              <p className="text-2xl font-bold">{countyUpdateResults.failedCount || 0}</p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-md">
              <p className="text-sm text-muted-foreground">Total Processed</p>
              <p className="text-2xl font-bold">{countyUpdateResults.totalProcessed || 0}</p>
            </div>
          </div>
          
          {countyUpdateResults.results && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">Successfully Updated</h4>
                <div className="max-h-60 overflow-y-auto p-2 bg-background rounded border">
                  {countyUpdateResults.results.updated && countyUpdateResults.results.updated.length > 0 ? (
                    <ul className="space-y-1">
                      {countyUpdateResults.results.updated.map((creek) => (
                        <li key={creek.id} className="text-sm">
                          {creek.name} <span className="text-muted-foreground">→</span> {creek.county}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No creeks were updated</p>
                  )}
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Failed Updates</h4>
                <div className="max-h-60 overflow-y-auto p-2 bg-background rounded border">
                  {countyUpdateResults.results.failed && countyUpdateResults.results.failed.length > 0 ? (
                    <ul className="space-y-1">
                      {countyUpdateResults.results.failed.map((creek) => (
                        <li key={creek.id} className="text-sm">
                          {creek.name} <span className="text-red-500">→</span> {creek.reason}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No failures occurred</p>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={() => setCountyUpdateResults(null)}>
              Close Results
            </Button>
          </div>
        </div>
      )}

      <div className="mt-4">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => handlePageChange(currentPage - 1)}
                className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
            {Array.from({ length: totalPages }, (_, i) => (
              <PaginationItem key={i + 1}>
                <PaginationLink
                  onClick={() => handlePageChange(i + 1)}
                  isActive={currentPage === i + 1}
                >
                  {i + 1}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                onClick={() => handlePageChange(currentPage + 1)}
                className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  );
}