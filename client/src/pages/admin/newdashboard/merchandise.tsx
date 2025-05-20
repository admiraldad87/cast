import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { 
  ShoppingBag, 
  Plus, 
  Filter, 
  Search, 
  ExternalLink, 
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  XCircle,
  Loader2
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import NewDashboard from '@/components/admin/NewDashboard';
import AdminPageLoader from '@/components/admin/AdminPageLoader';

// Sample data for merchandise sources
const SAMPLE_SOURCES = [
  {
    id: 1,
    name: 'Bass Pro Shops',
    url: 'https://www.basspro.com',
    description: 'Premier outdoor retailer specializing in fishing gear and equipment',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-01-15T12:00:00Z',
    products: 128,
    lastScraped: '2 hours ago'
  },
  {
    id: 2,
    name: 'Cabela\'s',
    url: 'https://www.cabelas.com',
    description: 'Outdoor recreation retailer with extensive fishing supplies',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-02-10T09:30:00Z',
    products: 96,
    lastScraped: '4 hours ago'
  },
  {
    id: 3,
    name: 'Tackle Warehouse',
    url: 'https://www.tacklewarehouse.com',
    description: 'Specialized in premium fishing gear and tackle',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-03-05T14:15:00Z',
    products: 215,
    lastScraped: '1 day ago'
  },
  {
    id: 4,
    name: 'Karl\'s Bait & Tackle',
    url: 'https://www.shopkarls.com',
    description: 'Online fishing tackle shop with great deals and exclusive content',
    isActive: false,
    logoUrl: null,
    updatedAt: '2025-02-20T11:20:00Z',
    products: 76,
    lastScraped: '1 week ago'
  },
  {
    id: 5,
    name: 'Dick\'s Sporting Goods',
    url: 'https://www.dickssportinggoods.com',
    description: 'Major sporting goods retailer with fishing department',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-01-25T16:45:00Z',
    products: 54,
    lastScraped: '3 days ago'
  },
  {
    id: 6,
    name: 'Amazon Fishing',
    url: 'https://www.amazon.com/fishing',
    description: 'E-commerce giant with extensive fishing equipment selection',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-03-01T10:10:00Z',
    products: 342,
    lastScraped: '8 hours ago'
  }
];

// Define the interface for merchandise sources
interface MerchandiseSource {
  id: number;
  name: string;
  url: string;
  description: string | null;
  isActive: boolean;
  logoUrl: string | null;
  updatedAt: string | null;
  products?: number;
  lastScraped?: string;
}

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

// Filter options component
const FilterOptions = ({ onStatusChange }: { onStatusChange: (status: string) => void }) => {
  return (
    <Tabs defaultValue="all" className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="all" onClick={() => onStatusChange('all')}>All</TabsTrigger>
        <TabsTrigger value="active" onClick={() => onStatusChange('active')}>Active</TabsTrigger>
        <TabsTrigger value="inactive" onClick={() => onStatusChange('inactive')}>Inactive</TabsTrigger>
      </TabsList>
    </Tabs>
  );
};

// Source card component
const SourceCard = ({ source }: { source: MerchandiseSource }) => {
  return (
    <motion.div variants={itemVariants}>
      <Card className="overflow-hidden">
        <CardHeader className="p-4 pb-2 flex flex-row items-start justify-between space-y-0">
          <div>
            <div className="flex items-center space-x-2">
              <CardTitle className="text-md font-bold">{source.name}</CardTitle>
              {source.isActive ? (
                <Badge variant="default" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30">
                  Active
                </Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">
                  Inactive
                </Badge>
              )}
            </div>
            <CardDescription className="mt-1">
              <a 
                href={source.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center hover:underline text-sm"
              >
                {source.url.replace(/(^\w+:|^)\/\//, '').replace(/\/$/, '')}
                <ExternalLink className="ml-1 h-3 w-3" />
              </a>
            </CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
                <span className="sr-only">Menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Eye className="mr-2 h-4 w-4" />
                View Products
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                {source.isActive ? (
                  <>
                    <XCircle className="mr-2 h-4 w-4" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Activate
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          {source.description && (
            <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
              {source.description}
            </p>
          )}
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
            <span>
              {source.products} products
            </span>
            <span>
              Last scraped: {source.lastScraped}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Add new source dialog
const AddSourceDialog = () => {
  const [open, setOpen] = useState(false);
  const [isActive, setIsActive] = useState(true);
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Add Source
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Merchandise Source</DialogTitle>
          <DialogDescription>
            Add a new source for merchandise and product tracking.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" placeholder="e.g. Bass Pro Shops" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="url">Website URL</Label>
            <Input id="url" placeholder="e.g. https://www.basspro.com" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Input id="description" placeholder="Brief description of this source" />
          </div>
          <div className="flex items-center space-x-2">
            <Switch id="isActive" checked={isActive} onCheckedChange={setIsActive} />
            <Label htmlFor="isActive">Active</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => setOpen(false)}>Save Source</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Merchandise page for the new admin dashboard
 * Mobile-inspired UI with sorting, filtering, and card-based layout
 */
const MerchandisePage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'name' | 'updatedAt'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
  // Fetch merchandise sources data
  const { data: sourcesData, isLoading, error } = useQuery<MerchandiseSource[]>({
    queryKey: ['/api/admin/merchandise-sources'],
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: false // Disable for now during UI development
  });
  
  // Use sample data for now
  const sources = sourcesData || SAMPLE_SOURCES;
  
  // Sort and filter sources
  const sortedAndFilteredSources = sources
    .filter(source => {
      // Apply active/inactive filter
      if (activeFilter === 'active') return source.isActive;
      if (activeFilter === 'inactive') return !source.isActive;
      return true;
    })
    .filter(source => 
      source.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      source.url.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (source.description && source.description.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortField === 'name') {
        return sortDirection === 'asc' 
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      } else {
        const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        return sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
      }
    });
  
  // Toggle sort direction
  const toggleSort = (field: 'name' | 'updatedAt') => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };
  
  return (
    <NewDashboard>
      <Helmet>
        <title>Merchandise Sources | Admin</title>
      </Helmet>
      
      <div className="container mx-auto">
        <div className="flex flex-col gap-6">
          {/* Page Header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold">Merchandise Sources</h1>
              <p className="text-muted-foreground">
                Manage sources for merchandise and price scraping
              </p>
            </div>
            <div className="flex gap-2">
              <AddSourceDialog />
            </div>
          </div>
          
          {/* Search and Filter Bar */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search sources..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="gap-2">
                      <Filter className="h-4 w-4" />
                      <span className="hidden sm:inline">Filter</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setActiveFilter('all')}>
                      All Sources
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setActiveFilter('active')}>
                      Active Only
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setActiveFilter('inactive')}>
                      Inactive Only
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="gap-2">
                      {sortDirection === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                      <span className="hidden sm:inline">Sort</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => toggleSort('name')}>
                      Name {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => toggleSort('updatedAt')}>
                      Last Updated {sortField === 'updatedAt' && (sortDirection === 'asc' ? '↑' : '↓')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            
            {/* Mobile filter tabs */}
            <div className="md:hidden">
              <FilterOptions 
                onStatusChange={(status) => setActiveFilter(status as 'all' | 'active' | 'inactive')} 
              />
            </div>
          </div>
          
          {/* Main Content */}
          <AdminPageLoader
            isLoading={false}
            isError={false}
            error={null}
            loadingMessage="Loading merchandise sources..."
          >
            {sortedAndFilteredSources.length > 0 ? (
              <motion.div 
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                variants={containerVariants}
                initial="hidden"
                animate="show"
              >
                {sortedAndFilteredSources.map(source => (
                  <SourceCard key={source.id} source={source} />
                ))}
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center p-8 bg-muted/40 rounded-lg">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <ShoppingBag className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-medium mb-2">No sources found</h3>
                <p className="text-muted-foreground text-center max-w-md mb-4">
                  {searchTerm 
                    ? `No sources match the search "${searchTerm}". Try a different term or clear your search.`
                    : 'No merchandise sources matching your filters. Adjust your filters or add a new source.'}
                </p>
                <Button onClick={() => {
                  setSearchTerm('');
                  setActiveFilter('all');
                }}>
                  Reset Filters
                </Button>
              </div>
            )}
          </AdminPageLoader>
        </div>
      </div>
    </NewDashboard>
  );
};

export default MerchandisePage;