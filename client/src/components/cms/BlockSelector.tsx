import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BlockType, BlockSelectorProps } from "./types";
import { useState } from "react";
import {
  Heading1,
  Type,
  Image,
  SeparatorHorizontal,
  MousePointerClick,
  AlertCircle,
  ListOrdered,
  Quote,
  Scaling,
  Columns3,
  Video,
  Table,
  Code,
  FileCode,
  Search,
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
    description: "Section titles of various levels",
    icon: <Heading1 className="h-6 w-6" />,
  },
  {
    type: "paragraph",
    name: "Paragraph",
    description: "Regular text content",
    icon: <Type className="h-6 w-6" />,
  },
  {
    type: "image",
    name: "Image",
    description: "Insert an image with caption",
    icon: <Image className="h-6 w-6" />,
  },
  {
    type: "divider",
    name: "Divider",
    description: "Visual separator between sections",
    icon: <SeparatorHorizontal className="h-6 w-6" />,
  },
  {
    type: "button",
    name: "Button",
    description: "Clickable button for actions or links",
    icon: <MousePointerClick className="h-6 w-6" />,
  },
  {
    type: "callout",
    name: "Callout",
    description: "Highlighted information box",
    icon: <AlertCircle className="h-6 w-6" />,
  },
  {
    type: "list",
    name: "List",
    description: "Ordered or unordered list of items",
    icon: <ListOrdered className="h-6 w-6" />,
  },
  {
    type: "quote",
    name: "Quote",
    description: "Quotation with optional citation",
    icon: <Quote className="h-6 w-6" />,
  },
  {
    type: "spacer",
    name: "Spacer",
    description: "Add vertical spacing between blocks",
    icon: <Scaling className="h-6 w-6" />,
  },
  {
    type: "columns",
    name: "Columns",
    description: "Multi-column layout for content",
    icon: <Columns3 className="h-6 w-6" />,
  },
  {
    type: "embed",
    name: "Embed",
    description: "Embed external content like videos",
    icon: <Video className="h-6 w-6" />,
  },
  {
    type: "table",
    name: "Table",
    description: "Tabular data with rows and columns",
    icon: <Table className="h-6 w-6" />,
  },
  {
    type: "code",
    name: "Code",
    description: "Code block with syntax highlighting",
    icon: <Code className="h-6 w-6" />,
  },
  {
    type: "html",
    name: "HTML",
    description: "Raw HTML for custom content",
    icon: <FileCode className="h-6 w-6" />,
  },
];

export function BlockSelector({ onSelectBlock, onClose }: BlockSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredBlocks = blockOptions.filter(block => {
    const query = searchQuery.toLowerCase();
    return (
      block.name.toLowerCase().includes(query) ||
      block.description.toLowerCase().includes(query)
    );
  });

  return (
    <Dialog open={true} onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Choose a Block</DialogTitle>
          <DialogDescription>
            Select the type of content block to add to your page
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search blocks..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-8"
              // Prevent form submission on Enter key
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                }
              }}
            />
          </div>
        </div>

        <ScrollArea className="h-[300px] pr-4">
          <div className="grid grid-cols-2 gap-2">
            {filteredBlocks.map(block => (
              <Button
                key={block.type}
                variant="outline"
                type="button"
                className="h-auto flex-col items-start p-4 justify-start text-left"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectBlock(block.type);
                }}
              >
                <div className="flex items-center w-full mb-2">
                  <div className="mr-2 rounded-full bg-muted p-1.5">
                    {block.icon}
                  </div>
                  <div className="font-medium">{block.name}</div>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {block.description}
                </p>
              </Button>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}