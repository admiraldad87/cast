import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Container } from '@/components/ui/container';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search } from 'lucide-react';
import MainLayout from '@/components/layout/main-layout';
import WordPressPostsList from '@/components/wordpress/wordpress-posts-list';
import { useQuery } from '@tanstack/react-query';

export default function BlogPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  
  // Debounce search input
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    
    return () => {
      clearTimeout(handler);
    };
  }, [search]);
  
  // Fetch categories for filter dropdown
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/wordpress/categories'],
    queryFn: async () => {
      const response = await fetch('/api/wordpress/categories');
      if (!response.ok) {
        throw new Error('Failed to fetch categories');
      }
      return response.json();
    },
  });
  
  return (
    <MainLayout>
      <Helmet>
        <title>Blog | OurCasts</title>
        <meta 
          name="description" 
          content="Read the latest news, tips, and updates from the OurCasts community." 
        />
      </Helmet>
      
      <div className="bg-primary/5 py-12">
        <Container>
          <h1 className="text-4xl font-bold mb-4">OurCasts Blog</h1>
          <p className="text-xl text-muted-foreground max-w-3xl">
            Stay up to date with the latest news, fishing tips, and community stories from the OurCasts team and our community of creek enthusiasts.
          </p>
        </Container>
      </div>
      
      <Container className="py-8">
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search articles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Categories</SelectItem>
              {categories?.map((cat: any) => (
                <SelectItem key={cat.id} value={cat.id.toString()}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <WordPressPostsList 
          searchTerm={debouncedSearch}
          categoryId={category ? parseInt(category) : undefined}
        />
      </Container>
    </MainLayout>
  );
}