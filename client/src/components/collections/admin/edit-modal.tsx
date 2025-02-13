import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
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

  if (!isOpen) return null;

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      <input {...form.register("label")} placeholder="Label" />
      <input {...form.register("url")} placeholder="URL" />
      <input {...form.register("icon")} placeholder="Icon" />
      <input
        type="number"
        {...form.register("order")} // Handling order input
        placeholder="Order"
      />
      <Button type="submit">Save Changes</Button>
    </form>
  );
}
