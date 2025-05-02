import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BlockSelectorProps, BlockType } from "./types";
import { 
  Heading1, Heading2, Heading3, 
  Text, ImageIcon, ListOrdered, Quote, 
  Sparkles, Columns, Minus, 
  ExternalLink, Table, Code, Hash
} from "lucide-react";

type BlockOption = {
  type: BlockType;
  name: string;
  description: string;
  icon: React.ReactNode;
};

const blockOptions: BlockOption[] = [
  {
    type: "heading",
    name: "Heading",
    description: "Section title with different levels",
    icon: <Heading1 className="h-6 w-6" />,
  },
  {
    type: "paragraph",
    name: "Paragraph",
    description: "Regular text block",
    icon: <Text className="h-6 w-6" />,
  },
  {
    type: "image",
    name: "Image",
    description: "Insert an image",
    icon: <ImageIcon className="h-6 w-6" />,
  },
  {
    type: "list",
    name: "List",
    description: "Bulleted or numbered list",
    icon: <ListOrdered className="h-6 w-6" />,
  },
  {
    type: "quote",
    name: "Quote",
    description: "Highlight a quote or excerpt",
    icon: <Quote className="h-6 w-6" />,
  },
  {
    type: "divider",
    name: "Divider",
    description: "Visual separator between blocks",
    icon: <Minus className="h-6 w-6" />,
  },
  {
    type: "button",
    name: "Button",
    description: "Add a clickable button",
    icon: <ExternalLink className="h-6 w-6" />,
  },
  {
    type: "callout",
    name: "Callout",
    description: "Highlight important information",
    icon: <Sparkles className="h-6 w-6" />,
  },
  {
    type: "columns",
    name: "Columns",
    description: "Multi-column layout",
    icon: <Columns className="h-6 w-6" />,
  },
  {
    type: "spacer",
    name: "Spacer",
    description: "Add vertical space",
    icon: <Minus className="h-6 w-6 rotate-90" />,
  },
  {
    type: "table",
    name: "Table",
    description: "Add tabular data",
    icon: <Table className="h-6 w-6" />,
  },
  {
    type: "code",
    name: "Code",
    description: "Add code snippet with syntax highlighting",
    icon: <Code className="h-6 w-6" />,
  },
  {
    type: "html",
    name: "HTML",
    description: "Add custom HTML",
    icon: <Hash className="h-6 w-6" />,
  },
];

export function BlockSelector({ onSelectBlock, onClose }: BlockSelectorProps) {
  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Add Block</DialogTitle>
        </DialogHeader>
        <ScrollArea className="flex-1 pr-4">
          <div className="grid grid-cols-1 gap-3 py-4">
            {blockOptions.map((block) => (
              <Button
                key={block.type}
                variant="outline"
                className="flex items-center justify-start gap-3 h-auto p-4"
                onClick={() => {
                  onSelectBlock(block.type);
                  onClose();
                }}
              >
                <div className="flex-shrink-0 p-2 bg-muted rounded-md">
                  {block.icon}
                </div>
                <div className="text-left">
                  <div className="font-medium">{block.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {block.description}
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

export default BlockSelector;