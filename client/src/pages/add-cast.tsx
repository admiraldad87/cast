import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CastForm from '@/components/casts/cast-form';

export default function AddCast() {
  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Add New Cast</CardTitle>
        </CardHeader>
        <CardContent>
          <CastForm />
        </CardContent>
      </Card>
    </div>
  );
}
