import { Block, BlockControlsProps } from "./types";
import { Button } from "@/components/ui/button";
import {
  ChevronUp,
  ChevronDown,
  Trash2,
  Copy,
  Settings,
  GripVertical,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function BlockControls({
  block,
  index,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onConfigure,
}: BlockControlsProps) {
  return (
    <div className="block-controls opacity-0 group-hover:opacity-100 transition-opacity absolute -left-12 top-0 bottom-0 flex flex-col justify-center gap-1">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8"
              onClick={() => onMoveUp(index)}
            >
              <ChevronUp className="h-4 w-4" />
              <span className="sr-only">Move Up</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Move Block Up</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8"
              onClick={() => onMoveDown(index)}
            >
              <ChevronDown className="h-4 w-4" />
              <span className="sr-only">Move Down</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Move Block Down</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8"
              onClick={() => onDuplicate(index)}
            >
              <Copy className="h-4 w-4" />
              <span className="sr-only">Duplicate</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Duplicate Block</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8"
              onClick={() => onConfigure(index)}
            >
              <Settings className="h-4 w-4" />
              <span className="sr-only">Configure</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Configure Block</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 text-destructive"
              onClick={() => onDelete(index)}
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Delete</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Delete Block</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <div className="absolute -left-4 top-0 bottom-0 flex items-center">
        <div className="cursor-move">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>
    </div>
  );
}