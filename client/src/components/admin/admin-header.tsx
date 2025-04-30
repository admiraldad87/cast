import React from 'react';
import { Settings } from "lucide-react";

interface AdminHeaderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export default function AdminHeader({ title, description, icon }: AdminHeaderProps) {
  return (
    <div className="flex flex-col items-start gap-0.5 sm:gap-2 pb-1 sm:pb-4 border-b mb-2 sm:mb-4">
      <div className="flex items-center">
        {icon || <Settings className="h-4 w-4 sm:h-5 sm:w-5 mr-1 sm:mr-2 text-primary" />}
        <h1 className="text-lg sm:text-xl md:text-2xl font-bold">{title}</h1>
      </div>
      {description && (
        <p className="text-xs sm:text-sm text-muted-foreground max-w-screen-md">{description}</p>
      )}
    </div>
  );
}