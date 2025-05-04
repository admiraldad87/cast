import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Block, BlockEditorProps } from "./types";
import { BlockSelector } from "./BlockSelector";
import { BlockRenderer } from "./BlockRenderer";
import { BlockControls } from "./BlockControls";
import { BlockImporter } from "./BlockImporter";

export function BlockEditor({ blocks, onChange, readOnly = false }: BlockEditorProps) {
  const [showBlockSelector, setShowBlockSelector] = useState(false);
  const [insertPosition, setInsertPosition] = useState(blocks.length);
  const [activeBlockIndex, setActiveBlockIndex] = useState<number | null>(null);
  const blockRefs = useRef<(HTMLDivElement | null)[]>([]);

  const handleAddBlock = (blockType: string) => {
    setShowBlockSelector(false);
    
    let newBlock: Block;
    
    switch (blockType) {
      case "heading":
        newBlock = {
          id: generateId(),
          type: "heading",
          content: "New Heading",
          level: 2
        };
        break;
      case "paragraph":
        newBlock = {
          id: generateId(),
          type: "paragraph",
          content: "Enter your content here..."
        };
        break;
      case "image":
        newBlock = {
          id: generateId(),
          type: "image",
          url: "",
          alt: ""
        };
        break;
      case "divider":
        newBlock = {
          id: generateId(),
          type: "divider"
        };
        break;
      case "button":
        newBlock = {
          id: generateId(),
          type: "button",
          text: "Click Me",
          url: "",
          variant: "primary",
          size: "default"
        };
        break;
      case "callout":
        newBlock = {
          id: generateId(),
          type: "callout",
          content: "Important information goes here...",
          variant: "info"
        };
        break;
      case "list":
        newBlock = {
          id: generateId(),
          type: "list",
          items: [
            { id: generateId(), content: "Item 1" },
            { id: generateId(), content: "Item 2" },
            { id: generateId(), content: "Item 3" }
          ],
          ordered: false
        };
        break;
      case "quote":
        newBlock = {
          id: generateId(),
          type: "quote",
          content: "Quote content goes here...",
          citation: "Author"
        };
        break;
      case "spacer":
        newBlock = {
          id: generateId(),
          type: "spacer",
          height: 40
        };
        break;
      case "columns":
        newBlock = {
          id: generateId(),
          type: "columns",
          columns: [
            { id: generateId(), content: [] },
            { id: generateId(), content: [] }
          ],
          columnCount: 2
        };
        break;
      case "embed":
        newBlock = {
          id: generateId(),
          type: "embed",
          url: "",
          embedType: "youtube"
        };
        break;
      case "table":
        newBlock = {
          id: generateId(),
          type: "table",
          rows: 3,
          cols: 3,
          data: [
            ["Header 1", "Header 2", "Header 3"],
            ["Cell 1", "Cell 2", "Cell 3"],
            ["Cell 4", "Cell 5", "Cell 6"]
          ],
          hasHeader: true
        };
        break;
      case "code":
        newBlock = {
          id: generateId(),
          type: "code",
          code: "",
          language: "javascript"
        };
        break;
      case "html":
        newBlock = {
          id: generateId(),
          type: "html",
          html: ""
        };
        break;
      default:
        newBlock = {
          id: generateId(),
          type: "paragraph",
          content: "Enter your content here..."
        };
    }
    
    const updatedBlocks = [...blocks];
    updatedBlocks.splice(insertPosition, 0, newBlock);
    onChange(updatedBlocks);

    // Focus the new block after it's added
    setTimeout(() => {
      setActiveBlockIndex(insertPosition);
    }, 100);
  };

  const handleUpdateBlock = (index: number, updatedBlock: Block) => {
    const newBlocks = [...blocks];
    newBlocks[index] = updatedBlock;
    onChange(newBlocks);
  };

  const handleDeleteBlock = (index: number) => {
    const newBlocks = [...blocks];
    newBlocks.splice(index, 1);
    onChange(newBlocks);
    setActiveBlockIndex(null);
  };

  const handleDuplicateBlock = (index: number) => {
    const blockToDuplicate = blocks[index];
    const duplicatedBlock = {
      ...blockToDuplicate,
      id: generateId()
    };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, duplicatedBlock);
    onChange(newBlocks);
  };

  const handleMoveBlockUp = (index: number) => {
    if (index === 0) return;
    const newBlocks = [...blocks];
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[index - 1];
    newBlocks[index - 1] = temp;
    onChange(newBlocks);
    setActiveBlockIndex(index - 1);
  };

  const handleMoveBlockDown = (index: number) => {
    if (index === blocks.length - 1) return;
    const newBlocks = [...blocks];
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[index + 1];
    newBlocks[index + 1] = temp;
    onChange(newBlocks);
    setActiveBlockIndex(index + 1);
  };

  const handleConfigureBlock = (index: number) => {
    // This will be implemented later for advanced block settings
    console.log("Configure block", index);
  };

  const openBlockSelector = (position: number) => {
    setInsertPosition(position);
    setShowBlockSelector(true);
  };

  const handleBlockClick = (index: number) => {
    setActiveBlockIndex(activeBlockIndex === index ? null : index);
  };

  return (
    <div 
      className="block-editor relative" 
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.key === 'Enter' && e.stopPropagation()}
    >
      {!readOnly && (
        <div className="mb-4 flex justify-end">
          <BlockImporter 
            onImport={onChange}
            currentBlocks={blocks}
          />
        </div>
      )}
      
      {blocks.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed rounded-md">
          <p className="text-muted-foreground mb-4">No content blocks yet</p>
          <Button 
            onClick={(e) => {
              e.stopPropagation();  
              openBlockSelector(0);
            }}
            className="gap-1"
            type="button"
          >
            <Plus className="h-4 w-4" /> Add Block
          </Button>
        </div>
      ) : (
        <div className="space-y-1">
          {blocks.map((block, index) => (
            <div
              key={block.id}
              ref={el => blockRefs.current[index] = el}
              className={`relative group p-4 rounded-md transition ${
                activeBlockIndex === index
                  ? "bg-muted/50 ring-1 ring-primary/20"
                  : "hover:bg-muted/30"
              }`}
              onClick={() => !readOnly && handleBlockClick(index)}
              data-active={activeBlockIndex === index}
            >
              <BlockRenderer 
                block={block}
                index={index}
                readOnly={readOnly}
                onUpdate={handleUpdateBlock}
              />
              
              {!readOnly && activeBlockIndex === index && (
                <BlockControls
                  block={block}
                  index={index}
                  onDelete={handleDeleteBlock}
                  onDuplicate={handleDuplicateBlock}
                  onMoveUp={handleMoveBlockUp}
                  onMoveDown={handleMoveBlockDown}
                  onConfigure={handleConfigureBlock}
                />
              )}
              
              {!readOnly && activeBlockIndex === index && (
                <div className="block-add-button absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 z-10">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-6 px-2 rounded-full shadow-sm gap-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      openBlockSelector(index + 1);
                    }}
                  >
                    <Plus className="h-3 w-3" />
                    <span className="text-xs">Add Block</span>
                  </Button>
                </div>
              )}
            </div>
          ))}
          
          {!readOnly && (
            <div className="pt-8 pb-4 text-center">
              <Button 
                variant="outline"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openBlockSelector(blocks.length);
                }}
                className="gap-1"
              >
                <Plus className="h-4 w-4" /> Add Block
              </Button>
            </div>
          )}
        </div>
      )}
      
      {showBlockSelector && !readOnly && (
        <BlockSelector 
          onSelectBlock={handleAddBlock}
          onClose={() => setShowBlockSelector(false)}
        />
      )}
    </div>
  );
}

function generateId() {
  return Math.random().toString(36).substring(2, 15);
}