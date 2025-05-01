import React from 'react';
import { useLocation } from 'wouter';
import MainLayout from '@/components/layout/main-layout';
import WordPressPostsList from '@/components/wordpress/wordpress-posts-list';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

export default function BlogPage() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeTab, setActiveTab] = React.useState('all');
  
  // Handle search submission
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Update the URL with search parameter
    const params = new URLSearchParams();
    if (searchQuery) params.append('search', searchQuery);
    navigate(`/blog?${params.toString()}`);
  };
  
  // Get categories based on tab
  const getCategoriesForTab = (tab: string): number[] => {
    switch (tab) {
      case 'fishing':
        return [1]; // Assuming 1 is the fishing category ID from WordPress
      case 'creek-data':
        return [2]; // Assuming 2 is the creek data category ID
      case 'tutorials':
        return [3]; // Assuming 3 is the tutorials category ID
      case 'news':
        return [4]; // Assuming 4 is the news category ID
      default:
        return [];
    }
  };
  
  return (
    <MainLayout>
      <div className="container max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <h1 className="text-4xl font-bold">OurCasts Blog</h1>
          
          {/* Search Form */}
          <form onSubmit={handleSearch} className="w-full md:w-auto relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full md:w-[300px]"
            />
          </form>
        </div>
        
        {/* Category Tabs */}
        <Tabs 
          defaultValue="all" 
          value={activeTab}
          onValueChange={setActiveTab}
          className="mb-8"
        >
          <TabsList className="grid grid-cols-2 md:grid-cols-5 gap-2">
            <TabsTrigger value="all">All Posts</TabsTrigger>
            <TabsTrigger value="fishing">Fishing</TabsTrigger>
            <TabsTrigger value="creek-data">Creek Data</TabsTrigger>
            <TabsTrigger value="tutorials">Tutorials</TabsTrigger>
            <TabsTrigger value="news">News</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-6">
            <WordPressPostsList
              title=""
              perPage={9}
              search={searchQuery}
            />
          </TabsContent>
          
          <TabsContent value="fishing" className="mt-6">
            <WordPressPostsList
              title=""
              perPage={9}
              categories={getCategoriesForTab('fishing')}
              search={searchQuery}
            />
          </TabsContent>
          
          <TabsContent value="creek-data" className="mt-6">
            <WordPressPostsList
              title=""
              perPage={9}
              categories={getCategoriesForTab('creek-data')}
              search={searchQuery}
            />
          </TabsContent>
          
          <TabsContent value="tutorials" className="mt-6">
            <WordPressPostsList
              title=""
              perPage={9}
              categories={getCategoriesForTab('tutorials')}
              search={searchQuery}
            />
          </TabsContent>
          
          <TabsContent value="news" className="mt-6">
            <WordPressPostsList
              title=""
              perPage={9}
              categories={getCategoriesForTab('news')}
              search={searchQuery}
            />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}