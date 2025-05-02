import React from 'react';
import { Block } from './types';
import { 
  Button 
} from '@/components/ui/button';
import { 
  DragHandleHorizontal, 
  Trash2, 
  PlusCircle, 
  Copy, 
  ArrowUp, 
  ArrowDown, 
  Settings 
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { DraggableProvidedDragHandleProps } from 'react-beautiful-dnd';

interface BlockControlsProps {
  block: Block;
  onDelete: () => void;
  onAddBlockBefore: () => void;
  onAddBlockAfter: () => void;
  dragHandleProps?: DraggableProvidedDragHandleProps;
  onDuplicate?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onSettings?: () => void;
}

export function BlockControls({
  block,
  onDelete,
  onAddBlockBefore,
  onAddBlockAfter,
  dragHandleProps,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onSettings,
}: BlockControlsProps) {
  return (
    <div className="absolute -left-12 top-0 bottom-0 flex flex-col items-center justify-start opacity-0 group-hover:opacity-100 transition-opacity">
      <div className="flex flex-col bg-muted/80 backdrop-blur-sm rounded-md shadow-sm">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div 
                className="p-1.5 cursor-move hover:bg-muted-foreground/10" 
                {...dragHandleProps}
              >
                <DragHandleHorizontal className="h-4 w-4 text-muted-foreground" />
              </div>
            </TooltipTrigger>
            <TooltipContent side="left">
              <p>Drag to reorder</p>
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-7 w-7"
                onClick={onAddBlockBefore}
              >
                <PlusCircle className="h-4 w-4 text-muted-foreground" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">
              <p>Add block before</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-7 w-7"
                onClick={onDelete}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">
              <p>Delete block</p>
            </TooltipContent>
          </Tooltip>

          {onDuplicate && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={onDuplicate}
                >
                  <Copy className="h-4 w-4 text-muted-foreground" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>Duplicate block</p>
              </TooltipContent>
            </Tooltip>
          )}

          {onMoveUp && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={onMoveUp}
                >
                  <ArrowUp className="h-4 w-4 text-muted-foreground" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>Move up</p>
              </TooltipContent>
            </Tooltip>
          )}

          {onMoveDown && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={onMoveDown}
                >
                  <ArrowDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>Move down</p>
              </TooltipContent>
            </Tooltip>
          )}

          {onSettings && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={onSettings}
                >
                  <Settings className="h-4 w-4 text-muted-foreground" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>Block settings</p>
              </TooltipContent>
            </Tooltip>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-7 w-7"
                onClick={onAddBlockAfter}
              >
                <PlusCircle className="h-4 w-4 text-muted-foreground" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">
              <p>Add block after</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}