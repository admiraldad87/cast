import { useState } from "react";
import { useLocation, useRoute } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { insertTutorialStepSchema, type TutorialStep } from "@/shared/schema";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import type { z } from "zod";

type FormData = z.infer<typeof insertTutorialStepSchema>;

export default function EditTutorialStepPage() {
  const [match, params] = useRoute("/admin/tutorials/:tutorialId/steps/:stepId");
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: step, isLoading } = useQuery<TutorialStep>({
    queryKey: ['/api/admin/tutorials', params?.tutorialId, 'steps', params?.stepId],
    enabled: !!params?.tutorialId && !!params?.stepId && params?.stepId !== "new",
  });

  const form = useForm<FormData>({
    resolver: zodResolver(insertTutorialStepSchema),
    defaultValues: {
      title: step?.title || "",
      content: step?.content || "",
      stepType: step?.stepType || "text",
      actionTarget: step?.actionTarget || "",
      stepReward: Number(step?.stepReward) || 0,
      verificationCriteria: step?.verificationCriteria || undefined,
      icon: step?.icon || "",
      highlightElement: step?.highlightElement || "",
      modalConfig: step?.modalConfig || undefined,
    },
  });

  // Rest of the component implementation remains the same
  return (
    <div className="space-y-8">
      {/* Component JSX remains the same */}
    </div>
  );
}
