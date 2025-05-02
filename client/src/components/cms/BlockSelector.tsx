import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BlockType } from './types';
import {
  Heading1,
  Heading2,
  Type,
  Image,
  ExternalLink,
  SeparatorHorizontal,
  List,
  LayoutGrid,
  Code2,
  Quote,
  ArrowDownUp,
  FileCode2,
  Video,
  Plus,
  Search,
} from 'lucide-react';

interface BlockOption {
  type: BlockType;
  icon: React.ReactNode;
  label: string;
  description: string;
}

const BLOCK_OPTIONS: BlockOption[] = [
  {
    type: BlockType.HEADING,
    icon: <Heading1 className="h-6 w-6" />,
    label: 'Heading',
    description: 'Large text for section headings',
  },
  {
    type: BlockType.PARAGRAPH,
    icon: <Type className="h-6 w-6" />,
    label: 'Paragraph',
    description: 'Basic text content',
  },
  {
    type: BlockType.IMAGE,
    icon: <Image className="h-6 w-6" />,
    label: 'Image',
    description: 'Upload or embed an image',
  },
  {
    type: BlockType.BUTTON,
    icon: <ExternalLink className="h-6 w-6" />,
    label: 'Button',
    description: 'Add a clickable button or link',
  },
  {
    type: BlockType.DIVIDER,
    icon: <SeparatorHorizontal className="h-6 w-6" />,
    label: 'Divider',
    description: 'Visual separator between sections',
  },
  {
    type: BlockType.LIST,
    icon: <List className="h-6 w-6" />,
    label: 'List',
    description: 'Ordered or unordered list of items',
  },
  {
    type: BlockType.COLUMNS,
    icon: <LayoutGrid className="h-6 w-6" />,
    label: 'Columns',
    description: 'Multi-column layout',
  },
  {
    type: BlockType.CODE,
    icon: <Code2 className="h-6 w-6" />,
    label: 'Code',
    description: 'Code block with syntax highlighting',
  },
  {
    type: BlockType.QUOTE,
    icon: <Quote className="h-6 w-6" />,
    label: 'Quote',
    description: 'Callout or testimonial quote',
  },
  {
    type: BlockType.SPACER,
    icon: <ArrowDownUp className="h-6 w-6" />,
    label: 'Spacer',
    description: 'Add vertical spacing',
  },
  {
    type: BlockType.HTML,
    icon: <FileCode2 className="h-6 w-6" />,
    label: 'Custom HTML',
    description: 'Add raw HTML code',
  },
  {
    type: BlockType.EMBED,
    icon: <Video className="h-6 w-6" />,
    label: 'Embed',
    description: 'Embed external content (video, map, etc.)',
  },
];

interface BlockSelectorProps {
  onSelect: (type: BlockType) => void;
}

export function BlockSelector({ onSelect }: BlockSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const filteredOptions = BLOCK_OPTIONS.filter(option => 
    option.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    option.description.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const handleSelect = (type: BlockType) => {
    onSelect(type);
    setOpen(false);
    setSearchTerm('');
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full py-6 border-2 border-dashed border-muted hover:border-muted-foreground/50 bg-muted/30">
          <Plus className="mr-2 h-5 w-5" />
          Add Content Block
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px] max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>Add Content Block</DialogTitle>
          <DialogDescription>
            Choose a block type to add to your page
          </DialogDescription>
          <div className="relative mt-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search blocks..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </DialogHeader>
        
        <ScrollArea className="mt-2 max-h-[60vh] pr-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {filteredOptions.map((option) => (
              <button
                key={option.type}
                className="flex flex-col items-start rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-ring"
                onClick={() => handleSelect(option.type)}
              >
                <div className="flex items-center">
                  <div className="mr-2 rounded-md bg-primary/10 p-1 text-primary">
                    {option.icon}
                  </div>
                  <div className="font-medium">{option.label}</div>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {option.description}
                </div>
              </button>
            ))}
          </div>
          
          {filteredOptions.length === 0 && (
            <div className="py-6 text-center">
              <p className="text-muted-foreground">No blocks match your search.</p>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

export default BlockSelector;