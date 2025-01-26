import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CastForm from '@/components/casts/cast-form';

export default function AddCast() {
  return (
    <div className="max-w-3xl mx-auto">
      <Card className="border-2">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-bold">Share Your Cast</CardTitle>
          <p className="text-muted-foreground">
            Share your fishing experience with the community. Add a video from YouTube or other platforms.
          </p>
        </CardHeader>
        <CardContent>
          <CastForm />
        </CardContent>
      </Card>
    </div>
  );
}