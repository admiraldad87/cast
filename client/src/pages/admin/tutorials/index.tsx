import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus } from "lucide-react";
import type { Tutorial } from "@shared/schema";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function TutorialsAdminPage() {
  const { data: tutorials, isLoading } = useQuery<Tutorial[]>({
    queryKey: ["/api/admin/tutorials"],
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Tutorials</h1>
          <p className="text-muted-foreground">
            Manage tutorials and guided walkthroughs
          </p>
        </div>
        <Link href="/admin/tutorials/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Tutorial
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Tutorials</CardTitle>
          <CardDescription>
            View and manage all tutorials in the system
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Trigger Page</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reward</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tutorials?.map((tutorial) => (
                <TableRow key={tutorial.id}>
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{tutorial.title}</span>
                      {tutorial.isOnboarding && (
                        <Badge variant="secondary" className="w-fit">
                          Onboarding
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{tutorial.triggerPage || "N/A"}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        tutorial.status === "published"
                          ? "default"
                          : tutorial.status === "draft"
                          ? "secondary"
                          : "destructive"
                      }
                    >
                      {tutorial.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {tutorial.totalReward ? `${tutorial.totalReward} BC` : "None"}
                  </TableCell>
                  <TableCell>
                    {format(new Date(tutorial.createdAt), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>
                    <Link href={`/admin/tutorials/${tutorial.id}/edit`}>
                      <Button variant="outline" size="sm">
                        Edit
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
