import { useState } from "react";
import { BlockEditorProps, Block, BlockType } from "./types";
import { BlockRenderer } from "./BlockRenderer";
import { BlockControls } from "./BlockControls";
import { BlockSelector } from "./BlockSelector";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { v4 as uuidv4 } from "uuid";

export function BlockEditor({ blocks, onChange, readOnly = false }: BlockEditorProps) {
  const [showBlockSelector, setShowBlockSelector] = useState(false);
  const [selectedBlockIndex, setSelectedBlockIndex] = useState<number | null>(null);

  const handleAddBlock = (blockType: BlockType) => {
    const newBlockId = uuidv4();
    let newBlock: Block;

    switch (blockType) {
      case "heading":
        newBlock = {
          id: newBlockId,
          type: "heading",
          content: "New Heading",
          level: 2,
        };
        break;
      case "paragraph":
        newBlock = {
          id: newBlockId,
          type: "paragraph",
          content: "Start writing your content here...",
        };
        break;
      case "image":
        newBlock = {
          id: newBlockId,
          type: "image",
          url: "",
          alt: "",
        };
        break;
      case "divider":
        newBlock = {
          id: newBlockId,
          type: "divider",
        };
        break;
      case "button":
        newBlock = {
          id: newBlockId,
          type: "button",
          text: "Click Me",
          url: "#",
          variant: "default",
          size: "md",
        };
        break;
      case "callout":
        newBlock = {
          id: newBlockId,
          type: "callout",
          content: "This is an important message.",
          variant: "default",
        };
        break;
      case "list":
        newBlock = {
          id: newBlockId,
          type: "list",
          items: [{ id: uuidv4(), content: "List item 1" }],
          listType: "bullet",
        };
        break;
      case "quote":
        newBlock = {
          id: newBlockId,
          type: "quote",
          content: "Quote content goes here",
          citation: "Source",
        };
        break;
      case "spacer":
        newBlock = {
          id: newBlockId,
          type: "spacer",
          height: 40,
        };
        break;
      case "columns":
        newBlock = {
          id: newBlockId,
          type: "columns",
          columns: [
            {
              id: uuidv4(),
              type: "columns",
              content: [
                {
                  id: uuidv4(),
                  type: "paragraph",
                  content: "Column 1 content",
                },
              ],
            },
            {
              id: uuidv4(),
              type: "columns",
              content: [
                {
                  id: uuidv4(),
                  type: "paragraph",
                  content: "Column 2 content",
                },
              ],
            },
          ],
          columnGap: "md",
          stackOn: "mobile",
        };
        break;
      case "embed":
        newBlock = {
          id: newBlockId,
          type: "embed",
          url: "",
          embedType: "youtube",
          aspectRatio: "16:9",
        };
        break;
      case "table":
        newBlock = {
          id: newBlockId,
          type: "table",
          rows: [
            {
              id: uuidv4(),
              cells: [
                { id: uuidv4(), content: "Header 1", header: true },
                { id: uuidv4(), content: "Header 2", header: true },
              ],
            },
            {
              id: uuidv4(),
              cells: [
                { id: uuidv4(), content: "Cell 1", header: false },
                { id: uuidv4(), content: "Cell 2", header: false },
              ],
            },
          ],
          hasHeaderRow: true,
        };
        break;
      case "code":
        newBlock = {
          id: newBlockId,
          type: "code",
          code: "// Your code here",
          language: "javascript",
          showLineNumbers: true,
        };
        break;
      case "html":
        newBlock = {
          id: newBlockId,
          type: "html",
          html: "<!-- Custom HTML here -->",
        };
        break;
      default:
        newBlock = {
          id: newBlockId,
          type: "paragraph",
          content: "Start writing your content here...",
        };
    }

    const updatedBlocks = [...blocks];
    
    if (selectedBlockIndex !== null) {
      // Insert after the selected block
      updatedBlocks.splice(selectedBlockIndex + 1, 0, newBlock);
    } else {
      // Add to the end
      updatedBlocks.push(newBlock);
    }
    
    onChange(updatedBlocks);
    setShowBlockSelector(false);
    setSelectedBlockIndex(null);
  };

  const handleUpdateBlock = (index: number, updatedBlock: Block) => {
    const updatedBlocks = [...blocks];
    updatedBlocks[index] = updatedBlock;
    onChange(updatedBlocks);
  };

  const handleDeleteBlock = (index: number) => {
    const updatedBlocks = [...blocks];
    updatedBlocks.splice(index, 1);
    onChange(updatedBlocks);
  };

  const handleDuplicateBlock = (index: number) => {
    const blockToDuplicate = blocks[index];
    const duplicatedBlock = {
      ...JSON.parse(JSON.stringify(blockToDuplicate)),
      id: uuidv4(),
    };
    const updatedBlocks = [...blocks];
    updatedBlocks.splice(index + 1, 0, duplicatedBlock);
    onChange(updatedBlocks);
  };

  const handleMoveBlockUp = (index: number) => {
    if (index === 0) return;
    const updatedBlocks = [...blocks];
    const blockToMove = updatedBlocks[index];
    updatedBlocks.splice(index, 1);
    updatedBlocks.splice(index - 1, 0, blockToMove);
    onChange(updatedBlocks);
  };

  const handleMoveBlockDown = (index: number) => {
    if (index === blocks.length - 1) return;
    const updatedBlocks = [...blocks];
    const blockToMove = updatedBlocks[index];
    updatedBlocks.splice(index, 1);
    updatedBlocks.splice(index + 1, 0, blockToMove);
    onChange(updatedBlocks);
  };

  const handleConfigureBlock = (index: number) => {
    // This would open a configuration dialog for the block
    // For now, we'll just console.log
    console.log("Configure block", blocks[index]);
  };

  return (
    <div className="block-editor space-y-8">
      {blocks.map((block, index) => (
        <div
          key={block.id}
          className="relative group border border-transparent hover:border-dashed hover:border-gray-300 rounded-md p-2 -mx-2"
        >
          {!readOnly && (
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
          <BlockRenderer
            block={block}
            index={index}
            readOnly={readOnly}
            onUpdate={handleUpdateBlock}
          />
        </div>
      ))}

      {!readOnly && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={() => {
              setSelectedBlockIndex(blocks.length - 1);
              setShowBlockSelector(true);
            }}
          >
            <PlusCircle className="h-4 w-4" />
            Add Block
          </Button>
        </div>
      )}

      {showBlockSelector && (
        <BlockSelector
          onSelectBlock={handleAddBlock}
          onClose={() => setShowBlockSelector(false)}
        />
      )}
    </div>
  );
}

export default BlockEditor;