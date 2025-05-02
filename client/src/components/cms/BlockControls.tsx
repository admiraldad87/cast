import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Settings,
  Trash,
  Copy,
} from 'lucide-react';
import { BlockType, ContentBlock } from './types';

interface BlockControlsProps {
  block: ContentBlock;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: (blockId: string) => void;
  onMoveDown: (blockId: string) => void;
  onDelete: (blockId: string) => void;
  onDuplicate: (blockId: string) => void;
  onEdit?: (blockId: string) => void;
}

export function BlockControls({
  block,
  index,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  onEdit,
}: BlockControlsProps) {
  const getBlockTypeName = (type: BlockType): string => {
    switch (type) {
      case BlockType.HEADING:
        return 'Heading';
      case BlockType.PARAGRAPH:
        return 'Paragraph';
      case BlockType.IMAGE:
        return 'Image';
      case BlockType.BUTTON:
        return 'Button';
      case BlockType.DIVIDER:
        return 'Divider';
      case BlockType.LIST:
        return 'List';
      case BlockType.COLUMNS:
        return 'Columns';
      case BlockType.CODE:
        return 'Code';
      case BlockType.QUOTE:
        return 'Quote';
      case BlockType.SPACER:
        return 'Spacer';
      case BlockType.HTML:
        return 'HTML';
      case BlockType.EMBED:
        return 'Embed';
      default:
        return 'Block';
    }
  };

  return (
    <div className="absolute -left-14 top-2 flex flex-col items-center opacity-0 group-hover:opacity-100 transition-opacity">
      <div className="flex flex-col gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
          title="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </Button>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title="Block options"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start">
            <DropdownMenuLabel>{getBlockTypeName(block.type)} Block</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {!isFirst && (
              <DropdownMenuItem onClick={() => onMoveUp(block.id)}>
                <ArrowUp className="mr-2 h-4 w-4" />
                Move Up
              </DropdownMenuItem>
            )}
            {!isLast && (
              <DropdownMenuItem onClick={() => onMoveDown(block.id)}>
                <ArrowDown className="mr-2 h-4 w-4" />
                Move Down
              </DropdownMenuItem>
            )}
            {onEdit && (
              <DropdownMenuItem onClick={() => onEdit(block.id)}>
                <Settings className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => onDuplicate(block.id)}>
              <Copy className="mr-2 h-4 w-4" />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(block.id)}
              className="text-destructive focus:text-destructive"
            >
              <Trash className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export default BlockControls;