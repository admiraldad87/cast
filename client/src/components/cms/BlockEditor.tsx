import React, { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { BlockType, ContentBlock, TextAlignment, HeadingLevel, ListType } from './types';
import BlockSelector from './BlockSelector';
import BlockControls from './BlockControls';
import BlockRenderer from './BlockRenderer';

interface BlockEditorProps {
  value: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
}

export function BlockEditor({ value, onChange }: BlockEditorProps) {
  const [blocks, setBlocks] = useState<ContentBlock[]>(value || []);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<string | null>(null);

  // Update parent when blocks change
  React.useEffect(() => {
    onChange(blocks);
  }, [blocks, onChange]);

  // Create a new block
  const handleAddBlock = useCallback((type: BlockType) => {
    const newBlock = createBlock(type);
    setBlocks(prevBlocks => [...prevBlocks, newBlock]);
  }, []);

  // Move a block up in the order
  const handleMoveUp = useCallback((blockId: string) => {
    setBlocks(prevBlocks => {
      const index = prevBlocks.findIndex(block => block.id === blockId);
      if (index <= 0) return prevBlocks;
      
      const newBlocks = [...prevBlocks];
      const temp = newBlocks[index - 1];
      newBlocks[index - 1] = newBlocks[index];
      newBlocks[index] = temp;
      
      // Update order property
      return newBlocks.map((block, i) => ({ ...block, order: i }));
    });
  }, []);

  // Move a block down in the order
  const handleMoveDown = useCallback((blockId: string) => {
    setBlocks(prevBlocks => {
      const index = prevBlocks.findIndex(block => block.id === blockId);
      if (index >= prevBlocks.length - 1) return prevBlocks;
      
      const newBlocks = [...prevBlocks];
      const temp = newBlocks[index + 1];
      newBlocks[index + 1] = newBlocks[index];
      newBlocks[index] = temp;
      
      // Update order property
      return newBlocks.map((block, i) => ({ ...block, order: i }));
    });
  }, []);

  // Delete a block
  const handleDeleteBlock = useCallback((blockId: string) => {
    setBlocks(prevBlocks => {
      const newBlocks = prevBlocks.filter(block => block.id !== blockId);
      // Update order property
      return newBlocks.map((block, i) => ({ ...block, order: i }));
    });
  }, []);

  // Duplicate a block
  const handleDuplicateBlock = useCallback((blockId: string) => {
    setBlocks(prevBlocks => {
      const index = prevBlocks.findIndex(block => block.id === blockId);
      const blockToDuplicate = prevBlocks[index];
      
      if (!blockToDuplicate) return prevBlocks;
      
      const duplicatedBlock = {
        ...JSON.parse(JSON.stringify(blockToDuplicate)),
        id: uuidv4(),
      };
      
      const newBlocks = [...prevBlocks];
      newBlocks.splice(index + 1, 0, duplicatedBlock);
      
      // Update order property
      return newBlocks.map((block, i) => ({ ...block, order: i }));
    });
  }, []);

  // Handle drag start
  const handleDragStart = useCallback((e: React.DragEvent, blockId: string) => {
    e.dataTransfer.setData('text/plain', blockId);
    setDraggedBlockId(blockId);
  }, []);

  // Handle drag over
  const handleDragOver = useCallback((e: React.DragEvent, blockId: string) => {
    e.preventDefault();
    setDragOverBlockId(blockId);
  }, []);

  // Handle drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    
    const draggedId = e.dataTransfer.getData('text/plain');
    const targetId = dragOverBlockId;
    
    if (!draggedId || !targetId || draggedId === targetId) {
      setDraggedBlockId(null);
      setDragOverBlockId(null);
      return;
    }
    
    setBlocks(prevBlocks => {
      const draggedIndex = prevBlocks.findIndex(block => block.id === draggedId);
      const targetIndex = prevBlocks.findIndex(block => block.id === targetId);
      
      if (draggedIndex === -1 || targetIndex === -1) return prevBlocks;
      
      const newBlocks = [...prevBlocks];
      const [draggedBlock] = newBlocks.splice(draggedIndex, 1);
      newBlocks.splice(targetIndex, 0, draggedBlock);
      
      // Update order property
      return newBlocks.map((block, i) => ({ ...block, order: i }));
    });
    
    setDraggedBlockId(null);
    setDragOverBlockId(null);
  }, [dragOverBlockId]);

  // Function to create a new block based on type
  const createBlock = (type: BlockType): ContentBlock => {
    const baseBlock = {
      id: uuidv4(),
      type,
      order: blocks.length,
    };

    switch (type) {
      case BlockType.HEADING:
        return {
          ...baseBlock,
          type: BlockType.HEADING,
          content: 'New Heading',
          level: HeadingLevel.H2,
          alignment: TextAlignment.LEFT,
        };
      
      case BlockType.PARAGRAPH:
        return {
          ...baseBlock,
          type: BlockType.PARAGRAPH,
          content: 'Add your content here...',
          alignment: TextAlignment.LEFT,
        };
      
      case BlockType.IMAGE:
        return {
          ...baseBlock,
          type: BlockType.IMAGE,
          src: 'https://via.placeholder.com/800x400?text=Add+Your+Image',
          alt: 'Description of the image',
          alignment: TextAlignment.CENTER,
        };
      
      case BlockType.BUTTON:
        return {
          ...baseBlock,
          type: BlockType.BUTTON,
          text: 'Click Me',
          url: '#',
          variant: 'primary',
          size: 'medium',
          alignment: TextAlignment.CENTER,
          openInNewTab: false,
        };
      
      case BlockType.DIVIDER:
        return {
          ...baseBlock,
          type: BlockType.DIVIDER,
          style: 'solid',
          width: 100,
        };
      
      case BlockType.LIST:
        return {
          ...baseBlock,
          type: BlockType.LIST,
          items: ['Item 1', 'Item 2', 'Item 3'],
          listType: ListType.UNORDERED,
        };
      
      case BlockType.COLUMNS:
        return {
          ...baseBlock,
          type: BlockType.COLUMNS,
          columns: [
            [
              {
                id: uuidv4(),
                type: BlockType.PARAGRAPH,
                order: 0,
                content: 'Column 1 content...',
                alignment: TextAlignment.LEFT,
              },
            ],
            [
              {
                id: uuidv4(),
                type: BlockType.PARAGRAPH,
                order: 0,
                content: 'Column 2 content...',
                alignment: TextAlignment.LEFT,
              },
            ],
          ],
          columnsCount: 2,
          columnGap: 16,
        };
      
      case BlockType.CODE:
        return {
          ...baseBlock,
          type: BlockType.CODE,
          content: '// Add your code here\nconsole.log("Hello World!");',
          language: 'javascript',
        };
      
      case BlockType.QUOTE:
        return {
          ...baseBlock,
          type: BlockType.QUOTE,
          content: 'Add your quote here...',
          citation: 'Author Name',
        };
      
      case BlockType.SPACER:
        return {
          ...baseBlock,
          type: BlockType.SPACER,
          height: 50,
        };
      
      case BlockType.HTML:
        return {
          ...baseBlock,
          type: BlockType.HTML,
          content: '<div>Add custom HTML here...</div>',
        };
      
      case BlockType.EMBED:
        return {
          ...baseBlock,
          type: BlockType.EMBED,
          url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          aspectRatio: '56.25%', // 16:9 aspect ratio
        };
      
      default:
        return {
          ...baseBlock,
          type: BlockType.PARAGRAPH,
          content: 'Add your content here...',
          alignment: TextAlignment.LEFT,
        };
    }
  };

  return (
    <div className="w-full space-y-6">
      {blocks.length > 0 ? (
        <div className="space-y-4">
          {blocks.map((block, index) => (
            <div 
              key={block.id} 
              className={`relative group p-4 border rounded-lg ${
                dragOverBlockId === block.id 
                  ? 'border-primary border-2' 
                  : 'border-muted hover:border-muted-foreground'
              } ${
                draggedBlockId === block.id 
                  ? 'opacity-50' 
                  : 'opacity-100'
              }`}
              draggable
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragOver={(e) => handleDragOver(e, block.id)}
              onDrop={handleDrop}
              onDragEnd={() => {
                setDraggedBlockId(null);
                setDragOverBlockId(null);
              }}
            >
              <BlockControls 
                block={block}
                index={index}
                isFirst={index === 0}
                isLast={index === blocks.length - 1}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
                onDelete={handleDeleteBlock}
                onDuplicate={handleDuplicateBlock}
              />
              <div className="relative pl-10">
                <BlockRenderer 
                  block={block} 
                  isEditing={true}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-muted/30 border border-dashed border-muted rounded-lg p-12 text-center">
          <h3 className="text-lg font-medium mb-2">Add Your First Block</h3>
          <p className="text-sm text-muted-foreground mb-6">
            Choose a content block to start building your page
          </p>
        </div>
      )}
      
      <BlockSelector onSelect={handleAddBlock} />
    </div>
  );
}

export default BlockEditor;