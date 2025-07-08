import CastManagement from '@/components/admin/cast-management';

export default function AdminCasts() {
  return (
    <div className="container px-2 sm:px-4 mx-auto">
      <h1 className="text-2xl font-bold mb-4 md:mb-6">Cast Management</h1>
      <CastManagement />
    </div>
  );
}
