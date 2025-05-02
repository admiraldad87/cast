import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { BlockSelector } from './BlockSelector';
import { BlockControls } from './BlockControls';
import { BlockRenderer } from './BlockRenderer';
import { ContentBlock, BlockType } from './types';
import { Plus } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface BlockEditorProps {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  readOnly?: boolean;
}

export function BlockEditor({ blocks, onChange, readOnly = false }: BlockEditorProps) {
  const handleAddBlock = useCallback((type: BlockType) => {
    let newBlock: ContentBlock;
    
    switch (type) {
      case BlockType.HEADING:
        newBlock = {
          id: uuidv4(),
          type: BlockType.HEADING,
          content: 'New Heading',
          level: 2,
        };
        break;
      case BlockType.PARAGRAPH:
        newBlock = {
          id: uuidv4(),
          type: BlockType.PARAGRAPH,
          content: 'Enter your text here...',
        };
        break;
      case BlockType.IMAGE:
        newBlock = {
          id: uuidv4(),
          type: BlockType.IMAGE,
          url: 'https://placehold.co/600x400?text=Image',
          alt: 'Description of the image',
        };
        break;
      case BlockType.BUTTON:
        newBlock = {
          id: uuidv4(),
          type: BlockType.BUTTON,
          label: 'Click Me',
          url: '#',
          variant: 'default',
          size: 'default',
        };
        break;
      case BlockType.DIVIDER:
        newBlock = {
          id: uuidv4(),
          type: BlockType.DIVIDER,
        };
        break;
      case BlockType.LIST:
        newBlock = {
          id: uuidv4(),
          type: BlockType.LIST,
          items: ['Item 1', 'Item 2', 'Item 3'],
          listType: 'unordered',
        };
        break;
      case BlockType.COLUMNS:
        newBlock = {
          id: uuidv4(),
          type: BlockType.COLUMNS,
          columns: [
            [
              {
                id: uuidv4(),
                type: BlockType.PARAGRAPH,
                content: 'Column 1 content...',
              },
            ],
            [
              {
                id: uuidv4(),
                type: BlockType.PARAGRAPH,
                content: 'Column 2 content...',
              },
            ],
          ],
          gap: 'md',
        };
        break;
      case BlockType.CODE:
        newBlock = {
          id: uuidv4(),
          type: BlockType.CODE,
          code: '// Add your code here\nconsole.log("Hello World");',
          language: 'javascript',
          showLineNumbers: true,
        };
        break;
      case BlockType.QUOTE:
        newBlock = {
          id: uuidv4(),
          type: BlockType.QUOTE,
          quote: 'The greatest glory in living lies not in never falling, but in rising every time we fall.',
          citation: 'Nelson Mandela',
        };
        break;
      case BlockType.SPACER:
        newBlock = {
          id: uuidv4(),
          type: BlockType.SPACER,
          height: 48,
        };
        break;
      case BlockType.HTML:
        newBlock = {
          id: uuidv4(),
          type: BlockType.HTML,
          html: '<div style="padding: 20px; background: #f0f0f0; border-radius: 8px;"><p>Custom HTML content goes here...</p></div>',
        };
        break;
      case BlockType.EMBED:
        newBlock = {
          id: uuidv4(),
          type: BlockType.EMBED,
          embedCode: '<iframe width="560" height="315" src="https://www.youtube.com/embed/dQw4w9WgXcQ" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>',
          aspectRatio: '16/9',
        };
        break;
      default:
        return;
    }
    
    onChange([...blocks, newBlock]);
  }, [blocks, onChange]);

  const handleMoveBlockUp = useCallback((id: string) => {
    const index = blocks.findIndex(block => block.id === id);
    if (index <= 0) return;
    
    const newBlocks = [...blocks];
    [newBlocks[index - 1], newBlocks[index]] = [newBlocks[index], newBlocks[index - 1]];
    onChange(newBlocks);
  }, [blocks, onChange]);

  const handleMoveBlockDown = useCallback((id: string) => {
    const index = blocks.findIndex(block => block.id === id);
    if (index === -1 || index >= blocks.length - 1) return;
    
    const newBlocks = [...blocks];
    [newBlocks[index], newBlocks[index + 1]] = [newBlocks[index + 1], newBlocks[index]];
    onChange(newBlocks);
  }, [blocks, onChange]);

  const handleDeleteBlock = useCallback((id: string) => {
    onChange(blocks.filter(block => block.id !== id));
  }, [blocks, onChange]);

  const handleDuplicateBlock = useCallback((id: string) => {
    const blockToDuplicate = blocks.find(block => block.id === id);
    if (!blockToDuplicate) return;
    
    // Create a deep copy and assign a new ID
    const duplicatedBlock = JSON.parse(JSON.stringify(blockToDuplicate));
    duplicatedBlock.id = uuidv4();
    
    // Insert after the original block
    const index = blocks.findIndex(block => block.id === id);
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, duplicatedBlock);
    onChange(newBlocks);
  }, [blocks, onChange]);

  return (
    <div className="space-y-6">
      {blocks.length > 0 ? (
        <div className="space-y-6">
          {blocks.map((block, index) => (
            <div key={block.id} className="relative group border rounded-md p-4">
              {!readOnly && (
                <BlockControls
                  block={block}
                  index={index}
                  isFirst={index === 0}
                  isLast={index === blocks.length - 1}
                  onMoveUp={handleMoveBlockUp}
                  onMoveDown={handleMoveBlockDown}
                  onDelete={handleDeleteBlock}
                  onDuplicate={handleDuplicateBlock}
                />
              )}
              <BlockRenderer block={block} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 border-2 border-dashed rounded-md">
          <div className="mx-auto w-16 h-16 flex items-center justify-center rounded-full bg-muted">
            <Plus className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="mt-4 text-lg font-medium">No content blocks yet</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Get started by adding your first content block below.
          </p>
        </div>
      )}
      
      {!readOnly && <BlockSelector onSelect={handleAddBlock} />}
    </div>
  );
}

export default BlockEditor;