
import React, { useState } from 'react';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  FileText, 
  Book, 
  Settings, 
  Search,
  ExternalLink,
  Download,
  Eye
} from 'lucide-react';

interface DocumentItem {
  title: string;
  description: string;
  path: string;
  category: string;
  type: 'markdown' | 'json' | 'sql' | 'text';
  size?: string;
  lastModified?: string;
}

const DOCUMENTATION_ITEMS: DocumentItem[] = [
  {
    title: 'Creek Import Instructions',
    description: 'Password salt management and creek import procedures with session cookies',
    path: 'docs/README.md',
    category: 'setup',
    type: 'markdown'
  },
  {
    title: 'Migration Package Documentation',
    description: 'Database migration instructions with environment variables and setup',
    path: 'ourcasts_migration_package/README.md',
    category: 'database',
    type: 'markdown'
  },
  {
    title: 'Create New Page Guide',
    description: 'Step-by-step guide for creating new pages in the application',
    path: 'docs/CREATE_NEW_PAGE.md',
    category: 'development',
    type: 'markdown'
  },
  {
    title: 'Permissions Documentation',
    description: 'User permissions and access control system documentation',
    path: 'docs/PERMISSIONS.md',
    category: 'security',
    type: 'markdown'
  },
  {
    title: 'Recent Changes Log',
    description: 'Log of recent changes and updates to the application',
    path: 'docs/RECENT_CHANGES.md',
    category: 'development',
    type: 'markdown'
  },
  {
    title: 'Site Improvement TODO',
    description: 'List of planned improvements and features for the site',
    path: 'docs/SITE_IMPROVEMENT_TODO.md',
    category: 'planning',
    type: 'markdown'
  },
  {
    title: 'Complete Sitemap',
    description: 'Comprehensive sitemap of all admin and public routes',
    path: 'ourcasts-complete-sitemap.md',
    category: 'reference',
    type: 'markdown'
  },
  {
    title: 'Admin API Routes',
    description: 'Complete list of admin API endpoints and routes',
    path: 'admin-api-routes.md',
    category: 'reference',
    type: 'markdown'
  },
  {
    title: 'Deployment Guide',
    description: 'Database migration and deployment instructions',
    path: 'database_migration_guide.md',
    category: 'deployment',
    type: 'markdown'
  }
];

export default function AdminDocumentation() {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewingDocument, setViewingDocument] = useState<string | null>(null);
  const [documentContent, setDocumentContent] = useState<string>('');

  // Redirect non-admin users
  if (!isLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin/documentation')}`);
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  const categories = Array.from(new Set(DOCUMENTATION_ITEMS.map(item => item.category)));
  
  const filteredDocs = DOCUMENTATION_ITEMS.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleViewDocument = async (doc: DocumentItem) => {
    try {
      const response = await fetch(`/api/admin/documentation/${encodeURIComponent(doc.path)}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (response.ok) {
        const content = await response.text();
        setDocumentContent(content);
        setViewingDocument(doc.title);
      } else {
        const errorText = await response.text();
        console.error('Failed to load document:', response.status, errorText);
        setDocumentContent(`Unable to load document content. Error: ${response.status} ${response.statusText}`);
        setViewingDocument(doc.title);
      }
    } catch (error) {
      console.error('Error loading document:', error);
      setDocumentContent('Error loading document content.');
      setViewingDocument(doc.title);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'setup': return <Settings className="h-4 w-4" />;
      case 'database': return <FileText className="h-4 w-4" />;
      case 'development': return <Book className="h-4 w-4" />;
      case 'security': return <Settings className="h-4 w-4" />;
      case 'planning': return <Book className="h-4 w-4" />;
      case 'reference': return <FileText className="h-4 w-4" />;
      case 'deployment': return <Settings className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'setup': return 'bg-blue-100 text-blue-800';
      case 'database': return 'bg-green-100 text-green-800';
      case 'development': return 'bg-purple-100 text-purple-800';
      case 'security': return 'bg-red-100 text-red-800';
      case 'planning': return 'bg-yellow-100 text-yellow-800';
      case 'reference': return 'bg-gray-100 text-gray-800';
      case 'deployment': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (viewingDocument) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Documentation Viewer</h1>
            <p className="text-muted-foreground">Viewing: {viewingDocument}</p>
          </div>
          <Button onClick={() => setViewingDocument(null)} variant="outline">
            Back to List
          </Button>
        </div>

        <Card>
          <CardContent className="p-6">
            <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg overflow-auto max-h-[70vh]">
              {documentContent}
            </pre>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Documentation Center</h1>
          <p className="text-muted-foreground">
            Access and manage project documentation files
          </p>
        </div>
      </div>

      <div className="flex gap-4 items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documentation..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
        
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 border rounded-md bg-white"
        >
          <option value="all">All Categories</option>
          {categories.map(category => (
            <option key={category} value={category}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocs.map((doc, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {getCategoryIcon(doc.category)}
                  <CardTitle className="text-lg">{doc.title}</CardTitle>
                </div>
                <Badge className={getCategoryColor(doc.category)}>
                  {doc.category}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {doc.description}
              </p>
              
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                <span>Type: {doc.type.toUpperCase()}</span>
                <span>Path: {doc.path}</span>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => handleViewDocument(doc)}
                  className="flex-1"
                >
                  <Eye className="h-3 w-3 mr-1" />
                  View
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const token = localStorage.getItem('token');
                    const url = `/api/admin/documentation/download/${encodeURIComponent(doc.path)}`;
                    if (token) {
                      fetch(url, {
                        headers: { 'Authorization': `Bearer ${token}` }
                      }).then(response => response.blob())
                        .then(blob => {
                          const url = window.URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = doc.path.split('/').pop() || 'document';
                          document.body.appendChild(a);
                          a.click();
                          window.URL.revokeObjectURL(url);
                          document.body.removeChild(a);
                        });
                    }
                  }}
                >
                  <Download className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredDocs.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No documents found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search terms or category filter.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
