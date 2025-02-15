import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Title: TestTest
export default function TestTest() {
  const { data, isLoading } = useQuery({
    queryKey: ['/api/test-test'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>TestTest</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Add your content here */}
        </CardContent>
      </Card>
    </div>
  );
}