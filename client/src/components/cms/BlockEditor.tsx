import React, { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { 
  Block, 
  BlockType,
  HeadingLevel,
  TextAlignment,
  ListType,
  EmbedType
} from './types';
import { BlockControls } from './BlockControls';
import { BlockRenderer } from './BlockRenderer';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { BlockSelector } from './BlockSelector';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';

interface BlockEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
  readOnly?: boolean;
}

export function BlockEditor({ blocks, onChange, readOnly = false }: BlockEditorProps) {
  const [showBlockSelector, setShowBlockSelector] = useState(false);
  const [selectorPosition, setSelectorPosition] = useState<number | null>(null);

  const handleAddBlock = useCallback((type: BlockType, position: number) => {
    const newBlock = createBlock(type);
    const updatedBlocks = [...blocks];
    updatedBlocks.splice(position, 0, newBlock);
    
    // Update order properties
    const reorderedBlocks = updatedBlocks.map((block, index) => ({
      ...block,
      order: index
    }));
    
    onChange(reorderedBlocks);
    setShowBlockSelector(false);
    setSelectorPosition(null);
  }, [blocks, onChange]);

  const handleUpdateBlock = useCallback((updatedBlock: Block) => {
    const index = blocks.findIndex(block => block.id === updatedBlock.id);
    if (index !== -1) {
      const updatedBlocks = [...blocks];
      updatedBlocks[index] = updatedBlock;
      onChange(updatedBlocks);
    }
  }, [blocks, onChange]);

  const handleDeleteBlock = useCallback((blockId: string) => {
    const updatedBlocks = blocks.filter(block => block.id !== blockId)
      .map((block, index) => ({
        ...block,
        order: index
      }));
    onChange(updatedBlocks);
  }, [blocks, onChange]);

  const handleDragEnd = useCallback((result: DropResult) => {
    if (!result.destination) return;
    
    const items = Array.from(blocks);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    
    // Update order properties
    const reorderedBlocks = items.map((block, index) => ({
      ...block,
      order: index
    }));
    
    onChange(reorderedBlocks);
  }, [blocks, onChange]);

  return (
    <div className="block-editor bg-background border rounded-md p-4">
      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="block-editor-droppable">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="space-y-6"
            >
              {blocks.length === 0 && !showBlockSelector && (
                <div className="text-center py-12 border-2 border-dashed border-muted rounded-md">
                  <p className="text-muted-foreground mb-4">Start building your page by adding blocks</p>
                  <Button 
                    onClick={() => {
                      setShowBlockSelector(true);
                      setSelectorPosition(0);
                    }}
                    variant="outline"
                  >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add block
                  </Button>
                </div>
              )}

              {blocks.map((block, index) => (
                <React.Fragment key={block.id}>
                  {showBlockSelector && selectorPosition === index && (
                    <BlockSelector
                      onSelect={(blockType) => handleAddBlock(blockType, index)}
                      onCancel={() => setShowBlockSelector(false)}
                    />
                  )}
                  <Draggable 
                    draggableId={block.id} 
                    index={index}
                    isDragDisabled={readOnly}
                  >
                    {(provided) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className="relative group"
                      >
                        {!readOnly && (
                          <BlockControls
                            block={block}
                            onDelete={() => handleDeleteBlock(block.id)}
                            dragHandleProps={provided.dragHandleProps}
                            onAddBlockBefore={() => {
                              setShowBlockSelector(true);
                              setSelectorPosition(index);
                            }}
                            onAddBlockAfter={() => {
                              setShowBlockSelector(true);
                              setSelectorPosition(index + 1);
                            }}
                          />
                        )}
                        <BlockRenderer
                          block={block}
                          onChange={handleUpdateBlock}
                          readOnly={readOnly}
                        />
                      </div>
                    )}
                  </Draggable>

                  {index === blocks.length - 1 && showBlockSelector && selectorPosition === blocks.length && (
                    <BlockSelector
                      onSelect={(blockType) => handleAddBlock(blockType, blocks.length)}
                      onCancel={() => setShowBlockSelector(false)}
                    />
                  )}
                </React.Fragment>
              ))}

              {provided.placeholder}

              {blocks.length > 0 && !showBlockSelector && !readOnly && (
                <div className="py-4 text-center">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowBlockSelector(true);
                      setSelectorPosition(blocks.length);
                    }}
                  >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add block
                  </Button>
                </div>
              )}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    </div>
  );
}

function createBlock(type: BlockType): Block {
  const id = uuidv4();
  const baseBlock = {
    id,
    type,
    order: 0
  };

  switch (type) {
    case BlockType.HEADING:
      return {
        ...baseBlock,
        type: BlockType.HEADING,
        content: 'New Heading',
        level: HeadingLevel.H2,
        alignment: TextAlignment.LEFT
      };
    
    case BlockType.PARAGRAPH:
      return {
        ...baseBlock,
        type: BlockType.PARAGRAPH,
        content: 'Start typing here...',
        alignment: TextAlignment.LEFT
      };
    
    case BlockType.IMAGE:
      return {
        ...baseBlock,
        type: BlockType.IMAGE,
        src: '',
        alt: '',
        caption: '',
        alignment: TextAlignment.CENTER
      };
    
    case BlockType.GALLERY:
      return {
        ...baseBlock,
        type: BlockType.GALLERY,
        images: [],
        columns: 3
      };

    case BlockType.VIDEO:
      return {
        ...baseBlock,
        type: BlockType.VIDEO,
        src: '',
        caption: '',
        autoplay: false,
        loop: false,
        muted: true,
        controls: true
      };

    case BlockType.QUOTE:
      return {
        ...baseBlock,
        type: BlockType.QUOTE,
        content: 'Enter quote text...',
        citation: '',
        alignment: TextAlignment.CENTER
      };

    case BlockType.CALL_TO_ACTION:
      return {
        ...baseBlock,
        type: BlockType.CALL_TO_ACTION,
        heading: 'Call to Action',
        content: 'Enter your call to action text here...',
        buttonText: 'Click Here',
        buttonUrl: '',
        alignment: TextAlignment.CENTER
      };

    case BlockType.BUTTON:
      return {
        ...baseBlock,
        type: BlockType.BUTTON,
        text: 'Button',
        url: '',
        variant: 'primary',
        size: 'md',
        alignment: TextAlignment.CENTER
      };

    case BlockType.DIVIDER:
      return {
        ...baseBlock,
        type: BlockType.DIVIDER,
        style: 'solid',
        thickness: 1
      };

    case BlockType.SPACER:
      return {
        ...baseBlock,
        type: BlockType.SPACER,
        height: 50
      };

    case BlockType.COLUMNS:
      return {
        ...baseBlock,
        type: BlockType.COLUMNS,
        columns: [
          {
            id: uuidv4(),
            blocks: [],
            width: 1
          },
          {
            id: uuidv4(),
            blocks: [],
            width: 1
          }
        ]
      };

    case BlockType.LIST:
      return {
        ...baseBlock,
        type: BlockType.LIST,
        listType: ListType.UNORDERED,
        items: ['Item 1', 'Item 2', 'Item 3']
      };

    case BlockType.TABLE:
      return {
        ...baseBlock,
        type: BlockType.TABLE,
        headers: ['Header 1', 'Header 2'],
        rows: [
          ['Cell 1', 'Cell 2'],
          ['Cell 3', 'Cell 4']
        ],
        caption: ''
      };

    case BlockType.CODE:
      return {
        ...baseBlock,
        type: BlockType.CODE,
        content: '// Enter code here',
        language: 'javascript'
      };

    case BlockType.HTML:
      return {
        ...baseBlock,
        type: BlockType.HTML,
        content: '<!-- Enter HTML here -->'
      };

    case BlockType.EMBED:
      return {
        ...baseBlock,
        type: BlockType.EMBED,
        embedType: EmbedType.YOUTUBE,
        url: '',
        caption: ''
      };

    case BlockType.CREEK_CARD:
      return {
        ...baseBlock,
        type: BlockType.CREEK_CARD,
        creekId: 0,
        showMetadata: true
      };

    case BlockType.CREATOR_CARD:
      return {
        ...baseBlock,
        type: BlockType.CREATOR_CARD,
        creatorId: 0,
        showStats: true
      };

    case BlockType.COLLECTION_CARD:
      return {
        ...baseBlock,
        type: BlockType.COLLECTION_CARD,
        collectionId: 0,
        showCount: true
      };

    case BlockType.FORM:
      return {
        ...baseBlock,
        type: BlockType.FORM,
        fields: [
          {
            id: uuidv4(),
            label: 'Name',
            type: 'text',
            placeholder: 'Enter your name',
            required: true
          },
          {
            id: uuidv4(),
            label: 'Email',
            type: 'email',
            placeholder: 'Enter your email',
            required: true
          }
        ],
        submitButtonText: 'Submit',
        successMessage: 'Thank you for your submission!',
        submitAction: 'email',
        submitConfig: {}
      };

    case BlockType.ACCORDION:
      return {
        ...baseBlock,
        type: BlockType.ACCORDION,
        items: [
          {
            id: uuidv4(),
            title: 'Accordion Item 1',
            content: 'Content for accordion item 1'
          },
          {
            id: uuidv4(),
            title: 'Accordion Item 2',
            content: 'Content for accordion item 2'
          }
        ]
      };

    case BlockType.TABS:
      return {
        ...baseBlock,
        type: BlockType.TABS,
        tabs: [
          {
            id: uuidv4(),
            title: 'Tab 1',
            content: 'Content for tab 1'
          },
          {
            id: uuidv4(),
            title: 'Tab 2',
            content: 'Content for tab 2'
          }
        ],
        defaultTab: 0
      };

    default:
      return {
        ...baseBlock,
        type: BlockType.PARAGRAPH,
        content: '',
        alignment: TextAlignment.LEFT
      };
  }
}