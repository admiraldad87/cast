import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { 
  Users as UsersIcon, 
  Plus, 
  Filter, 
  Search, 
  MoreVertical,
  Edit,
  Trash2,
  UserPlus,
  Mail,
  Shield,
  ShieldAlert,
  ArrowUpDown,
  UserCheck,
  UserX,
  Check,
  X,
  ChevronDown,
  CalendarRange,
  ExternalLink
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import NewDashboard from '@/components/admin/NewDashboard';
import AdminPageLoader from '@/components/admin/AdminPageLoader';

// Define user role types
type UserRole = 'admin' | 'creator' | 'user' | 'guest';

// Define user status types
type UserStatus = 'active' | 'pending' | 'suspended';

// Define user interface
interface User {
  id: number;
  username: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  role: UserRole;
  status: UserStatus;
  isVerified: boolean;
  joinedAt: string;
  lastLogin?: string;
  creatorId?: number;
  hasCreatorProfile?: boolean;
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

// Sample users data
const SAMPLE_USERS: User[] = [
  {
    id: 1,
    username: "johndoe",
    name: "John Doe",
    email: "john@example.com",
    avatarUrl: "",
    role: "admin",
    status: "active",
    isVerified: true,
    joinedAt: "2025-01-10T08:30:00Z",
    lastLogin: "2025-05-19T14:25:00Z",
    hasCreatorProfile: true,
    creatorId: 1
  },
  {
    id: 2,
    username: "janedoe",
    name: "Jane Doe",
    email: "jane@example.com",
    avatarUrl: "",
    role: "creator",
    status: "active",
    isVerified: true,
    joinedAt: "2025-01-15T10:20:00Z",
    lastLogin: "2025-05-18T09:15:00Z",
    hasCreatorProfile: true,
    creatorId: 2
  },
  {
    id: 3,
    username: "mikebrown",
    name: "Mike Brown",
    email: "mike@example.com",
    avatarUrl: "",
    role: "user",
    status: "active",
    isVerified: true,
    joinedAt: "2025-02-05T15:40:00Z",
    lastLogin: "2025-05-15T18:30:00Z"
  },
  {
    id: 4,
    username: "sarahsmith",
    name: "Sarah Smith",
    email: "sarah@example.com",
    avatarUrl: "",
    role: "user",
    status: "pending",
    isVerified: false,
    joinedAt: "2025-05-01T11:10:00Z",
    lastLogin: "2025-05-01T11:30:00Z"
  },
  {
    id: 5,
    username: "davidwilson",
    name: "David Wilson",
    email: "david@example.com",
    avatarUrl: "",
    role: "user",
    status: "suspended",
    isVerified: true,
    joinedAt: "2025-03-20T09:05:00Z",
    lastLogin: "2025-04-10T16:45:00Z"
  },
  {
    id: 6,
    username: "emmajohnson",
    name: "Emma Johnson",
    email: "emma@example.com",
    avatarUrl: "",
    role: "creator",
    status: "active",
    isVerified: true,
    joinedAt: "2025-02-28T13:25:00Z",
    lastLogin: "2025-05-17T11:20:00Z",
    hasCreatorProfile: true,
    creatorId: 3
  },
  {
    id: 7,
    username: "alexturner",
    name: "Alex Turner",
    email: "alex@example.com",
    avatarUrl: "",
    role: "user",
    status: "active",
    isVerified: true,
    joinedAt: "2025-04-15T16:30:00Z",
    lastLogin: "2025-05-16T14:55:00Z"
  }
];

// Helper components for the users page
const UserRoleBadge = ({ role }: { role: UserRole }) => {
  const badgeStyles = {
    admin: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    creator: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    user: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    guest: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300"
  };
  
  const roleIcons = {
    admin: <ShieldAlert className="h-3 w-3 mr-1" />,
    creator: <UserCheck className="h-3 w-3 mr-1" />,
    user: <Check className="h-3 w-3 mr-1" />,
    guest: <ChevronDown className="h-3 w-3 mr-1" />
  };
  
  return (
    <Badge 
      variant="outline" 
      className={`${badgeStyles[role]} flex items-center capitalize`}
    >
      {roleIcons[role]}
      {role}
    </Badge>
  );
};

const UserStatusBadge = ({ status }: { status: UserStatus }) => {
  const badgeStyles = {
    active: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    suspended: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
  };
  
  const statusIcons = {
    active: <Check className="h-3 w-3 mr-1" />,
    pending: <CalendarRange className="h-3 w-3 mr-1" />,
    suspended: <X className="h-3 w-3 mr-1" />
  };
  
  return (
    <Badge 
      variant="outline" 
      className={`${badgeStyles[status]} flex items-center capitalize`}
    >
      {statusIcons[status]}
      {status}
    </Badge>
  );
};

// Filter tabs component
const FilterOptions = ({ onStatusChange }: { onStatusChange: (status: string) => void }) => {
  return (
    <Tabs defaultValue="all" className="w-full">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="all" onClick={() => onStatusChange('all')}>All</TabsTrigger>
        <TabsTrigger value="active" onClick={() => onStatusChange('active')}>Active</TabsTrigger>
        <TabsTrigger value="pending" onClick={() => onStatusChange('pending')}>Pending</TabsTrigger>
        <TabsTrigger value="suspended" onClick={() => onStatusChange('suspended')}>Suspended</TabsTrigger>
      </TabsList>
    </Tabs>
  );
};

// Add new user dialog
const AddUserDialog = () => {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<UserRole>('user');
  const [isVerified, setIsVerified] = useState(false);
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <UserPlus className="h-4 w-4" />
          Add User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New User</DialogTitle>
          <DialogDescription>
            Create a new user account in the system.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input id="username" placeholder="johndoe" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="john@example.com" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" placeholder="John" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" placeholder="Doe" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="role">Role</Label>
            <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
              <SelectTrigger id="role">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="creator">Creator</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Temporary Password</Label>
            <Input id="password" type="password" placeholder="Enter temporary password" />
          </div>
          <div className="flex items-center space-x-2">
            <Switch id="isVerified" checked={isVerified} onCheckedChange={setIsVerified} />
            <Label htmlFor="isVerified">Mark as verified</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => setOpen(false)}>Create User</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/**
 * User Management Page for the new admin dashboard
 * Mobile-inspired UI with sorting, filtering, and responsive table layout
 */
const UsersManagementPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortColumn, setSortColumn] = useState<'username' | 'role' | 'status' | 'joinedAt'>('username');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  
  // Fetch users data
  const { data: userData, isLoading, error } = useQuery<User[]>({
    queryKey: ['/api/admin/users'],
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: false // Disable for now during UI development
  });
  
  // Use sample data for now
  const users = userData || SAMPLE_USERS;
  
  // Filter and sort users
  const filteredUsers = users
    .filter(user => {
      // Apply status filter
      if (statusFilter !== 'all' && user.status !== statusFilter) {
        return false;
      }
      
      // Apply role filter
      if (roleFilter !== 'all' && user.role !== roleFilter) {
        return false;
      }
      
      // Apply search filter
      return (
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.name && user.name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    })
    .sort((a, b) => {
      // Apply sorting
      if (sortColumn === 'username') {
        return sortDirection === 'asc' 
          ? a.username.localeCompare(b.username)
          : b.username.localeCompare(a.username);
      } else if (sortColumn === 'role') {
        return sortDirection === 'asc'
          ? a.role.localeCompare(b.role)
          : b.role.localeCompare(a.role);
      } else if (sortColumn === 'status') {
        return sortDirection === 'asc'
          ? a.status.localeCompare(b.status)
          : b.status.localeCompare(a.status);
      } else { // joinedAt
        const dateA = new Date(a.joinedAt).getTime();
        const dateB = new Date(b.joinedAt).getTime();
        return sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
      }
    });
  
  // Toggle sort by column
  const toggleSort = (column: 'username' | 'role' | 'status' | 'joinedAt') => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };
  
  // Toggle user selection
  const toggleUserSelection = (userId: number) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };
  
  // Toggle all user selection
  const toggleAllSelection = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map(user => user.id));
    }
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };
  
  return (
    <NewDashboard>
      <Helmet>
        <title>User Management | Admin</title>
      </Helmet>
      
      <div className="container mx-auto">
        <div className="flex flex-col gap-6">
          {/* Page Header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold">User Management</h1>
              <p className="text-muted-foreground">
                Manage user accounts, roles, and permissions
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <AddUserDialog />
              
              {selectedUsers.length > 0 && (
                <Button variant="outline" className="gap-2">
                  <Mail className="h-4 w-4" />
                  Email Selected ({selectedUsers.length})
                </Button>
              )}
            </div>
          </div>
          
          {/* Search and Filter Bar */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Select value={roleFilter} onValueChange={(value) => setRoleFilter(value as ('all' | UserRole))}>
                  <SelectTrigger className="w-[140px]">
                    <span className="flex items-center">
                      <Shield className="h-4 w-4 mr-2" />
                      {roleFilter === 'all' ? 'All Roles' : roleFilter.charAt(0).toUpperCase() + roleFilter.slice(1)}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="creator">Creator</SelectItem>
                    <SelectItem value="user">User</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ('all' | UserStatus))}>
                  <SelectTrigger className="w-[140px]">
                    <span className="flex items-center">
                      <Filter className="h-4 w-4 mr-2" />
                      {statusFilter === 'all' ? 'All Status' : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Mobile filter tabs */}
            <div className="md:hidden">
              <FilterOptions 
                onStatusChange={(status) => setStatusFilter(status as 'all' | UserStatus)} 
              />
            </div>
          </div>
          
          {/* Main Content */}
          <AdminPageLoader
            isLoading={false}
            isError={false}
            error={null}
            loadingMessage="Loading users..."
          >
            <Card>
              <CardContent className="p-0">
                {filteredUsers.length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            <Checkbox 
                              checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                              onCheckedChange={toggleAllSelection}
                              aria-label="Select all users"
                            />
                          </TableHead>
                          <TableHead 
                            className="cursor-pointer"
                            onClick={() => toggleSort('username')}
                          >
                            <div className="flex items-center">
                              User
                              {sortColumn === 'username' && (
                                <ArrowUpDown className={`ml-1 h-4 w-4 ${sortDirection === 'desc' ? 'rotate-180' : ''}`} />
                              )}
                            </div>
                          </TableHead>
                          <TableHead 
                            className="cursor-pointer hidden md:table-cell"
                            onClick={() => toggleSort('role')}
                          >
                            <div className="flex items-center">
                              Role
                              {sortColumn === 'role' && (
                                <ArrowUpDown className={`ml-1 h-4 w-4 ${sortDirection === 'desc' ? 'rotate-180' : ''}`} />
                              )}
                            </div>
                          </TableHead>
                          <TableHead 
                            className="cursor-pointer"
                            onClick={() => toggleSort('status')}
                          >
                            <div className="flex items-center">
                              Status
                              {sortColumn === 'status' && (
                                <ArrowUpDown className={`ml-1 h-4 w-4 ${sortDirection === 'desc' ? 'rotate-180' : ''}`} />
                              )}
                            </div>
                          </TableHead>
                          <TableHead 
                            className="cursor-pointer hidden md:table-cell"
                            onClick={() => toggleSort('joinedAt')}
                          >
                            <div className="flex items-center">
                              Joined
                              {sortColumn === 'joinedAt' && (
                                <ArrowUpDown className={`ml-1 h-4 w-4 ${sortDirection === 'desc' ? 'rotate-180' : ''}`} />
                              )}
                            </div>
                          </TableHead>
                          <TableHead className="w-12"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredUsers.map(user => (
                          <TableRow key={user.id}>
                            <TableCell>
                              <Checkbox 
                                checked={selectedUsers.includes(user.id)}
                                onCheckedChange={() => toggleUserSelection(user.id)}
                                aria-label={`Select ${user.username}`}
                              />
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9">
                                  <AvatarImage src={user.avatarUrl} alt={user.username} />
                                  <AvatarFallback>{user.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col">
                                  <div className="font-medium">{user.name || user.username}</div>
                                  <div className="text-sm text-muted-foreground">{user.email}</div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <UserRoleBadge role={user.role} />
                              {user.hasCreatorProfile && (
                                <Badge variant="outline" className="ml-2 text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/10 dark:text-blue-300">
                                  Creator
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <UserStatusBadge status={user.status} />
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <div className="text-sm">{formatDate(user.joinedAt)}</div>
                              {user.lastLogin && (
                                <div className="text-xs text-muted-foreground">
                                  Last login: {formatDate(user.lastLogin)}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <MoreVertical className="h-4 w-4" />
                                    <span className="sr-only">Actions</span>
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit User
                                  </DropdownMenuItem>
                                  {user.hasCreatorProfile && (
                                    <DropdownMenuItem>
                                      <ExternalLink className="mr-2 h-4 w-4" />
                                      View Creator Profile
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem>
                                    <Mail className="mr-2 h-4 w-4" />
                                    Send Email
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  {user.status === 'active' ? (
                                    <DropdownMenuItem>
                                      <UserX className="mr-2 h-4 w-4" />
                                      Suspend User
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem>
                                      <UserCheck className="mr-2 h-4 w-4" />
                                      Activate User
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem className="text-destructive">
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete User
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 bg-muted/20">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                      <UsersIcon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-lg font-medium mb-2">No users found</h3>
                    <p className="text-muted-foreground text-center max-w-md mb-4">
                      {searchTerm 
                        ? `No users match the search "${searchTerm}". Try a different term or clear your search.`
                        : 'No users matching your filters. Adjust your filters or add a new user.'}
                    </p>
                    <Button onClick={() => {
                      setSearchTerm('');
                      setStatusFilter('all');
                      setRoleFilter('all');
                    }}>
                      Reset Filters
                    </Button>
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex justify-between py-4">
                <div className="text-sm text-muted-foreground">
                  Showing {filteredUsers.length} of {users.length} users
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled>
                    Next
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </AdminPageLoader>
        </div>
      </div>
    </NewDashboard>
  );
};

export default UsersManagementPage;