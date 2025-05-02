import React from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Heading1,
  Heading2,
  Heading3,
  TextQuote,
  ListOrdered,
  ImageIcon,
  Link,
  Columns,
  SeparatorHorizontal,
  Code,
  MoveVertical,
  FileCode,
  ExternalLink,
  Type
} from 'lucide-react';
import { BlockType } from './types';

interface BlockOption {
  type: BlockType;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const blockOptions: BlockOption[] = [
  {
    type: BlockType.HEADING,
    label: 'Heading',
    icon: <Heading1 className="h-5 w-5" />,
    description: 'Section title with six levels of hierarchy',
  },
  {
    type: BlockType.PARAGRAPH,
    label: 'Paragraph',
    icon: <Type className="h-5 w-5" />,
    description: 'Text content with formatting options',
  },
  {
    type: BlockType.IMAGE,
    label: 'Image',
    icon: <ImageIcon className="h-5 w-5" />,
    description: 'Upload or embed an image',
  },
  {
    type: BlockType.BUTTON,
    label: 'Button',
    icon: <Link className="h-5 w-5" />,
    description: 'Add a call-to-action button',
  },
  {
    type: BlockType.DIVIDER,
    label: 'Divider',
    icon: <SeparatorHorizontal className="h-5 w-5" />,
    description: 'Add a horizontal line divider',
  },
  {
    type: BlockType.LIST,
    label: 'List',
    icon: <ListOrdered className="h-5 w-5" />,
    description: 'Ordered or unordered list',
  },
  {
    type: BlockType.COLUMNS,
    label: 'Columns',
    icon: <Columns className="h-5 w-5" />,
    description: 'Multiple column layout',
  },
  {
    type: BlockType.CODE,
    label: 'Code',
    icon: <Code className="h-5 w-5" />,
    description: 'Code snippet with syntax highlighting',
  },
  {
    type: BlockType.QUOTE,
    label: 'Quote',
    icon: <TextQuote className="h-5 w-5" />,
    description: 'Blockquote with optional citation',
  },
  {
    type: BlockType.SPACER,
    label: 'Spacer',
    icon: <MoveVertical className="h-5 w-5" />,
    description: 'Add vertical spacing',
  },
  {
    type: BlockType.HTML,
    label: 'HTML',
    icon: <FileCode className="h-5 w-5" />,
    description: 'Custom HTML code',
  },
  {
    type: BlockType.EMBED,
    label: 'Embed',
    icon: <ExternalLink className="h-5 w-5" />,
    description: 'Embed external content',
  },
];

interface BlockSelectorProps {
  onSelect: (blockType: BlockType) => void;
}

export function BlockSelector({ onSelect }: BlockSelectorProps) {
  const [open, setOpen] = React.useState(false);

  const handleSelect = (blockType: BlockType) => {
    onSelect(blockType);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full">
          + Add Block
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle>Add Content Block</DialogTitle>
          <DialogDescription>
            Choose a content block type to add to your page.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 py-4">
          {blockOptions.map((option) => (
            <Button
              key={option.type}
              variant="outline"
              className="flex flex-col h-auto space-y-2 p-4 hover:bg-accent justify-start"
              onClick={() => handleSelect(option.type)}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-md border border-muted">
                {option.icon}
              </div>
              <div className="space-y-1 text-left">
                <h3 className="font-medium">{option.label}</h3>
                <p className="text-xs text-muted-foreground">{option.description}</p>
              </div>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default BlockSelector;