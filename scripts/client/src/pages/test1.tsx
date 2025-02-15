
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import React from 'react';

export default function test1() {
  // Example query
  const { data, isLoading } = useQuery(['/test1'], fetchtest1);

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      <h1>test1 Page</h1>
      {/* Page content here */}
      <Button onClick={() => alert('Action performed!')}>Action</Button>
    </div>
  );
}

async function fetchtest1() {
  const response = await fetch('/api/test1');
  return response.json();
}
