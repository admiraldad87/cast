
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import type { Creator } from "@db/schema";

type AdminCreatorEditModalProps = {
  creator: Creator;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function AdminCreatorEditModal({
  creator,
  open,
  onOpenChange,
}: AdminCreatorEditModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      creator_channel_name: formData.get("creator_channel_name"),
      creator_channel_description: formData.get("creator_channel_description"),
      creator_type: formData.get("creator_type"),
      creator_channel_youtube: formData.get("creator_channel_youtube"),
      creator_channel_tiktok: formData.get("creator_channel_tiktok"),
      creator_channel_instagram: formData.get("creator_channel_instagram"),
      creator_channel_facebook: formData.get("creator_channel_facebook"),
      creator_channel_x: formData.get("creator_channel_x"),
      admin_notes: formData.get("admin_notes"),
      internal_rating: formData.get("internal_rating"),
      // content_quality_score removed - should be calculated by the system algorithm only
    };

    try {
      const response = await fetch(`/api/admin/creators/${creator.id}/edit`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      await queryClient.invalidateQueries({ queryKey: ["/api/admin/creators"] });
      toast({ title: "Success", description: "Creator updated successfully" });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Creator (Admin)</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="creator_channel_name">Channel Name</Label>
              <Input
                id="creator_channel_name"
                name="creator_channel_name"
                defaultValue={creator.creator_channel_name}
                required
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="creator_channel_description">Description</Label>
              <Textarea
                id="creator_channel_description"
                name="creator_channel_description"
                defaultValue={creator.creator_channel_description || ""}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="creator_type">Category</Label>
              <Select name="creator_type" defaultValue={creator.creator_type?.toString() || "mixed"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bass">Bass</SelectItem>
                  <SelectItem value="cat">Cat</SelectItem>
                  <SelectItem value="pan">Pan</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="admin_notes">Admin Notes</Label>
              <Textarea
                id="admin_notes"
                name="admin_notes"
                defaultValue={creator.admin_notes || ""}
                placeholder="Private notes visible only to admins"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="internal_rating">Internal Rating</Label>
                <Input
                  id="internal_rating"
                  name="internal_rating"
                  type="number"
                  min="1"
                  max="10"
                  defaultValue={creator.internal_rating || "5"}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="content_quality_score">Content Quality Score (Algorithm-based)</Label>
                <Input
                  id="content_quality_score"
                  name="content_quality_score"
                  type="number"
                  min="1"
                  max="100"
                  defaultValue={creator.content_quality_score || "50"}
                  disabled
                  className="bg-muted cursor-not-allowed opacity-70"
                />
                <p className="text-xs text-muted-foreground">This score is calculated automatically by the system</p>
              </div>
            </div>

            {/* Social Media Links */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="creator_channel_youtube">YouTube URL</Label>
                <Input
                  id="creator_channel_youtube"
                  name="creator_channel_youtube"
                  type="url"
                  defaultValue={creator.creator_channel_youtube || ""}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="creator_channel_tiktok">TikTok URL</Label>
                <Input
                  id="creator_channel_tiktok"
                  name="creator_channel_tiktok"
                  type="url"
                  defaultValue={creator.creator_channel_tiktok || ""}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
