import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BlockControlsProps } from "./types";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Settings,
  Trash2,
  MoreHorizontal,
} from "lucide-react";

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
    <div className="absolute right-0 top-0 -mt-4 -mr-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 flex">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 rounded-full bg-muted hover:bg-muted-foreground/20"
        onClick={() => onMoveUp(index)}
        title="Move Up"
      >
        <ArrowUp className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 rounded-full bg-muted hover:bg-muted-foreground/20"
        onClick={() => onMoveDown(index)}
        title="Move Down"
      >
        <ArrowDown className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 rounded-full bg-muted hover:bg-muted-foreground/20"
        onClick={() => onDuplicate(index)}
        title="Duplicate"
      >
        <Copy className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 rounded-full bg-muted hover:bg-muted-foreground/20"
        onClick={() => onConfigure(index)}
        title="Settings"
      >
        <Settings className="h-4 w-4" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full bg-muted hover:bg-muted-foreground/20"
            title="More Options"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onDelete(index)} className="text-destructive">
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default BlockControls;