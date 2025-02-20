import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export default function TutorialBuilderPage() {
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: "",
    description: "",
    rewardAmount: "",
  });

  const { data: templates, isLoading } = useQuery({
    queryKey: ["/api/admin/tutorial-templates"],
    queryFn: async () => {
      const response = await fetch("/api/admin/tutorial-templates");
      if (!response.ok) throw new Error("Failed to fetch tutorial templates");
      return response.json();
    },
  });

  const handleCreateTemplate = async () => {
    console.log("We have a problem at the handle");

    try {
      setIsCreating(true);
      const response = await fetch("/api/admin/tutorial-templates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newTemplate),
      });

      if (!response.ok) {
        console.log("We have a problem at the response");
        throw new Error(await response.text());
      }

      toast({
        title: "Success",
        description: "Tutorial template created successfully",
      });

      // Reset form and refresh data
      setNewTemplate({
        name: "",
        description: "",
        rewardAmount: "",
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/admin/tutorial-templates"],
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Tutorial Builder</CardTitle>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create New Tutorial
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Tutorial Template</DialogTitle>
                <DialogDescription>
                  Create a new tutorial template. You can add pages after
                  creating the template.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Input
                    placeholder="Tutorial Name"
                    value={newTemplate.name}
                    onChange={(e) =>
                      setNewTemplate((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Textarea
                    placeholder="Description"
                    value={newTemplate.description}
                    onChange={(e) =>
                      setNewTemplate((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Input
                    placeholder="Reward Amount"
                    type="number"
                    step="0.01"
                    value={newTemplate.rewardAmount}
                    onChange={(e) =>
                      setNewTemplate((prev) => ({
                        ...prev,
                        rewardAmount: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={handleCreateTemplate}
                  disabled={!newTemplate.name || isCreating}
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Template"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Reward Amount</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates?.map((template: any) => (
                  <TableRow key={template.id}>
                    <TableCell>{template.name}</TableCell>
                    <TableCell>{template.description}</TableCell>
                    <TableCell>{template.rewardAmount}</TableCell>
                    <TableCell>
                      {format(
                        new Date(template.createdAt),
                        "MMM d, yyyy HH:mm",
                      )}
                    </TableCell>
                    <TableCell>
                      {template.isActive ? "Active" : "Inactive"}
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        Edit Pages
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
