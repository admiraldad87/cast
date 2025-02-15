
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import React from 'react';

export default function CreatePage() {
  // Example query
  const { data, isLoading } = useQuery(['/CreatePage'], fetchCreatePage);

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      <h1>CreatePage Page</h1>
      {/* Page content here */}
      <Button onClick={() => alert('Action performed!')}>Action</Button>
    </div>
  );
}

async function fetchCreatePage() {
  const response = await fetch('/api/CreatePage');
  return response.json();
}
