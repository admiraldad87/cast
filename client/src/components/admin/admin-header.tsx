import React from 'react';
import { Settings } from "lucide-react";

interface AdminHeaderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export default function AdminHeader({ title, description, icon }: AdminHeaderProps) {
  return (
    <div className="flex flex-col items-start gap-1 sm:gap-2 pb-2 sm:pb-4 border-b">
      <div className="flex items-center">
        {icon || <Settings className="h-5 w-5 sm:h-6 sm:w-6 mr-1.5 sm:mr-2 text-primary" />}
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">{title}</h1>
      </div>
      {description && (
        <p className="text-sm sm:text-base text-muted-foreground">{description}</p>
      )}
    </div>
  );
}