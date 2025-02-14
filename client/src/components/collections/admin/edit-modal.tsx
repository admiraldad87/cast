
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const formSchema = z.object({
  label: z.string().min(1, "Label is required"),
  url: z.string().url("Must be a valid URL"),
  icon: z.string().optional(),
  order: z.number().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface EditModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: FormData | null;
  onSave: (data: FormData) => void;
}

export default function EditModal({
  isOpen,
  onClose,
  item,
  onSave,
}: EditModalProps) {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: item || {
      label: "",
      url: "",
      icon: "",
      order: undefined,
    },
  });

  const handleSubmit = (data: FormData) => {
    onSave(data);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Menu Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="space-y-2">
            <input {...form.register("label")} placeholder="Label" className="w-full p-2 border rounded" />
            <input {...form.register("url")} placeholder="URL" className="w-full p-2 border rounded" />
            <input {...form.register("icon")} placeholder="Icon" className="w-full p-2 border rounded" />
            <input
              type="number"
              {...form.register("order")}
              placeholder="Order"
              className="w-full p-2 border rounded"
            />
          </div>
          <Button type="submit" className="w-full">Save Changes</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
