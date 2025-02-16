import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Title: Test001
export default function Test001() {
  const { data, isLoading } = useQuery({
    queryKey: ['/api/test001'],
  });
  router.get('/', async (req, res) => {
    try {
      res.json({ message: 'Hello from test001 API' });
    } catch (error) {
      console.error('Error in test001 API:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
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
          <CardTitle>Test001</CardTitle>
        </CardHeader>
        <CardContent>
          <p>This is the Test001 page. Add your content here.</p>
          <div className="mt-4">
            <Button>Example Button</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}