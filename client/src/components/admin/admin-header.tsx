import React from 'react';
import { Settings } from "lucide-react";

interface AdminHeaderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export default function AdminHeader({ title, description, icon }: AdminHeaderProps) {
  return (
    <div className="flex flex-col items-start gap-2 pb-4 border-b">
      <div className="flex items-center">
        {icon || <Settings className="h-6 w-6 mr-2 text-primary" />}
        <h1 className="text-3xl font-bold">{title}</h1>
      </div>
      {description && (
        <p className="text-muted-foreground">{description}</p>
      )}
    </div>
  );
}