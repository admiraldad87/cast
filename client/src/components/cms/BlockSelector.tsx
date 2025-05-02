import React from 'react';
import { BlockType } from './types';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Heading1,
  Heading2,
  Text,
  Image,
  Images,
  Video,
  Quote,
  Megaphone,
  ExternalLink,
  Minus,
  MoveVertical,
  Columns,
  List,
  Table,
  Code,
  FileCode,
  Droplets,
  UserCircle,
  Folder,
  FileText,
  LayoutGrid,
  X,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface BlockSelectorProps {
  onSelect: (blockType: BlockType) => void;
  onCancel: () => void;
}

interface BlockOption {
  type: BlockType;
  name: string;
  description: string;
  icon: React.ReactNode;
  category: 'basic' | 'media' | 'layout' | 'interactive' | 'custom';
}

export function BlockSelector({ onSelect, onCancel }: BlockSelectorProps) {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [activeCategory, setActiveCategory] = React.useState<string | null>(null);

  const blockOptions: BlockOption[] = [
    // Basic blocks
    {
      type: BlockType.HEADING,
      name: 'Heading',
      description: 'Section heading with multiple levels',
      icon: <Heading1 className="h-6 w-6" />,
      category: 'basic',
    },
    {
      type: BlockType.PARAGRAPH,
      name: 'Paragraph',
      description: 'Basic text content',
      icon: <Text className="h-6 w-6" />,
      category: 'basic',
    },
    {
      type: BlockType.LIST,
      name: 'List',
      description: 'Ordered or unordered list',
      icon: <List className="h-6 w-6" />,
      category: 'basic',
    },
    {
      type: BlockType.QUOTE,
      name: 'Quote',
      description: 'Highlighted quote text with citation',
      icon: <Quote className="h-6 w-6" />,
      category: 'basic',
    },

    // Media blocks
    {
      type: BlockType.IMAGE,
      name: 'Image',
      description: 'Single image with caption',
      icon: <Image className="h-6 w-6" />,
      category: 'media',
    },
    {
      type: BlockType.GALLERY,
      name: 'Gallery',
      description: 'Multiple images in a grid',
      icon: <Images className="h-6 w-6" />,
      category: 'media',
    },
    {
      type: BlockType.VIDEO,
      name: 'Video',
      description: 'Video player with controls',
      icon: <Video className="h-6 w-6" />,
      category: 'media',
    },
    {
      type: BlockType.EMBED,
      name: 'Embed', 
      description: 'Embed external content',
      icon: <ExternalLink className="h-6 w-6" />,
      category: 'media',
    },

    // Layout blocks
    {
      type: BlockType.COLUMNS,
      name: 'Columns',
      description: 'Multi-column layout',
      icon: <Columns className="h-6 w-6" />,
      category: 'layout',
    },
    {
      type: BlockType.DIVIDER,
      name: 'Divider',
      description: 'Horizontal rule to separate content',
      icon: <Minus className="h-6 w-6" />,
      category: 'layout',
    },
    {
      type: BlockType.SPACER,
      name: 'Spacer',
      description: 'Add vertical space',
      icon: <MoveVertical className="h-6 w-6" />,
      category: 'layout',
    },
    {
      type: BlockType.TABLE,
      name: 'Table',
      description: 'Tabular data with rows and columns',
      icon: <Table className="h-6 w-6" />,
      category: 'layout',
    },

    // Interactive blocks
    {
      type: BlockType.BUTTON,
      name: 'Button',
      description: 'Clickable button with link',
      icon: <ExternalLink className="h-6 w-6" />,
      category: 'interactive',
    },
    {
      type: BlockType.CALL_TO_ACTION,
      name: 'Call to Action',
      description: 'Attention-grabbing action prompt',
      icon: <Megaphone className="h-6 w-6" />,
      category: 'interactive',
    },
    {
      type: BlockType.FORM,
      name: 'Form',
      description: 'Input form with customizable fields',
      icon: <FileText className="h-6 w-6" />,
      category: 'interactive',
    },
    {
      type: BlockType.ACCORDION,
      name: 'Accordion',
      description: 'Expandable content sections',
      icon: <ChevronDown className="h-6 w-6" />,
      category: 'interactive',
    },
    {
      type: BlockType.TABS,
      name: 'Tabs',
      description: 'Tabbed content interface',
      icon: <LayoutGrid className="h-6 w-6" />,
      category: 'interactive',
    },

    // Custom blocks
    {
      type: BlockType.CODE,
      name: 'Code Block',
      description: 'Formatted code with syntax highlighting',
      icon: <Code className="h-6 w-6" />,
      category: 'custom',
    },
    {
      type: BlockType.HTML,
      name: 'HTML',
      description: 'Custom HTML code',
      icon: <FileCode className="h-6 w-6" />,
      category: 'custom',
    },
    {
      type: BlockType.CREEK_CARD,
      name: 'Creek Card',
      description: 'Display creek information',
      icon: <Droplets className="h-6 w-6" />,
      category: 'custom',
    },
    {
      type: BlockType.CREATOR_CARD,
      name: 'Creator Card',
      description: 'Display creator profile',
      icon: <UserCircle className="h-6 w-6" />,
      category: 'custom',
    },
    {
      type: BlockType.COLLECTION_CARD,
      name: 'Collection Card',
      description: 'Display a collection of casts',
      icon: <Folder className="h-6 w-6" />,
      category: 'custom',
    },
  ];

  const categories = [
    { id: 'basic', name: 'Basic' },
    { id: 'media', name: 'Media' },
    { id: 'layout', name: 'Layout' },
    { id: 'interactive', name: 'Interactive' },
    { id: 'custom', name: 'Custom' },
  ];

  const filteredBlocks = blockOptions.filter(block => {
    const matchesSearch = 
      searchTerm === '' || 
      block.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      block.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = 
      activeCategory === null || 
      block.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <Card className="w-full border-2 border-primary/20 shadow-md mb-6">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center">
          <CardTitle>Add Block</CardTitle>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <CardDescription>
          Choose a block to add to your page
        </CardDescription>
        <div className="pt-3">
          <Input
            type="text"
            placeholder="Search blocks..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex flex-wrap gap-2">
          <Button
            variant={activeCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveCategory(null)}
          >
            All
          </Button>
          {categories.map(category => (
            <Button
              key={category.id}
              variant={activeCategory === category.id ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCategory(category.id)}
            >
              {category.name}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredBlocks.map(block => (
            <Button
              key={block.type}
              variant="outline"
              className={cn(
                "h-auto flex flex-col items-start text-left p-4 hover:bg-secondary/20",
                "justify-start space-y-2"
              )}
              onClick={() => onSelect(block.type)}
            >
              <div className="flex w-full items-center">
                <div className="mr-2 bg-primary/10 p-1.5 rounded-md">
                  {block.icon}
                </div>
                <div className="font-medium">{block.name}</div>
              </div>
              <div className="text-sm text-muted-foreground">{block.description}</div>
            </Button>
          ))}
        </div>

        {filteredBlocks.length === 0 && (
          <div className="text-center py-6 text-muted-foreground">
            No blocks match your search. Try different keywords.
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </CardFooter>
    </Card>
  );
}