import React, { createContext, useState, useContext, useCallback, ReactNode } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';

type TutorialDialogContextType = {
  isOpen: boolean;
  content: ReactNode | null;
  openDialog: (content: ReactNode) => void;
  closeDialog: () => void;
  updateContent: (content: ReactNode) => void;
};

const TutorialDialogContext = createContext<TutorialDialogContextType | null>(null);

export function useTutorialDialog() {
  const context = useContext(TutorialDialogContext);
  if (!context) {
    throw new Error('useTutorialDialog must be used within a TutorialDialogProvider');
  }
  return context;
}

interface TutorialDialogProviderProps {
  children: ReactNode;
}

export function TutorialDialogProvider({ children }: TutorialDialogProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [content, setContent] = useState<ReactNode | null>(null);
  
  const openDialog = useCallback((newContent: ReactNode) => {
    console.log("Opening tutorial dialog with content");
    setContent(newContent);
    setIsOpen(true);
  }, []);
  
  const closeDialog = useCallback(() => {
    console.log("Closing tutorial dialog");
    setIsOpen(false);
    // Remove content with a slight delay to prevent flickering during transitions
    setTimeout(() => {
      setContent(null);
    }, 300);
  }, []);
  
  const updateContent = useCallback((newContent: ReactNode) => {
    console.log("Updating tutorial dialog content");
    setContent(newContent);
  }, []);
  
  return (
    <TutorialDialogContext.Provider
      value={{
        isOpen,
        content,
        openDialog,
        closeDialog,
        updateContent,
      }}
    >
      {children}
      
      {/* Global dialog that will be controlled by the context */}
      <Dialog 
        open={isOpen} 
        onOpenChange={(value) => {
          console.log("Dialog onOpenChange:", value);
          if (!value) {
            closeDialog();
          }
        }}
      >
        {content}
      </Dialog>
    </TutorialDialogContext.Provider>
  );
}