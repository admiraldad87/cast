import { useState } from "react";
import {
  Block,
  HeadingBlock,
  ParagraphBlock,
  ImageBlock,
  DividerBlock,
  ButtonBlock,
  CalloutBlock,
  ListBlock,
  QuoteBlock,
  SpacerBlock,
  ColumnsBlock,
  EmbedBlock,
  TableBlock,
  CodeBlock,
  HtmlBlock,
  BlockRendererProps
} from "./types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  Info,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

function generateId() {
  return Math.random().toString(36).substring(2, 15);
}

// Heading Block
function HeadingBlockRenderer({
  block,
  readOnly,
  onUpdate,
}: {
  block: HeadingBlock;
  readOnly?: boolean;
  onUpdate: (updatedBlock: Block) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);

  const handleContentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({
      ...block,
      content: e.target.value,
    });
  };

  const handleLevelChange = (level: string) => {
    const levelNum = parseInt(level);
    onUpdate({
      ...block,
      level: levelNum as 1 | 2 | 3 | 4 | 5 | 6,
    });
  };

  if (readOnly) {
    switch (block.level) {
      case 1:
        return <h1 className="text-4xl font-bold mb-4">{block.content}</h1>;
      case 2:
        return <h2 className="text-3xl font-bold mb-3">{block.content}</h2>;
      case 3:
        return <h3 className="text-2xl font-bold mb-2">{block.content}</h3>;
      case 4:
        return <h4 className="text-xl font-bold mb-2">{block.content}</h4>;
      case 5:
        return <h5 className="text-lg font-bold mb-1">{block.content}</h5>;
      case 6:
        return <h6 className="text-base font-bold mb-1">{block.content}</h6>;
      default:
        return <h2 className="text-3xl font-bold mb-3">{block.content}</h2>;
    }
  }

  return (
    <div className="block-heading group">
      {isEditing ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Input
              value={block.content}
              onChange={handleContentChange}
              placeholder="Heading text"
              className="flex-1"
            />
            <Select
              value={block.level.toString()}
              onValueChange={handleLevelChange}
            >
              <SelectTrigger className="w-20">
                <SelectValue placeholder="H2" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">H1</SelectItem>
                <SelectItem value="2">H2</SelectItem>
                <SelectItem value="3">H3</SelectItem>
                <SelectItem value="4">H4</SelectItem>
                <SelectItem value="5">H5</SelectItem>
                <SelectItem value="6">H6</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div
          className="cursor-text transition-colors"
          onClick={() => setIsEditing(true)}
        >
          {block.level === 1 && (
            <h1 className="text-4xl font-bold mb-4">{block.content}</h1>
          )}
          {block.level === 2 && (
            <h2 className="text-3xl font-bold mb-3">{block.content}</h2>
          )}
          {block.level === 3 && (
            <h3 className="text-2xl font-bold mb-2">{block.content}</h3>
          )}
          {block.level === 4 && (
            <h4 className="text-xl font-bold mb-2">{block.content}</h4>
          )}
          {block.level === 5 && (
            <h5 className="text-lg font-bold mb-1">{block.content}</h5>
          )}
          {block.level === 6 && (
            <h6 className="text-base font-bold mb-1">{block.content}</h6>
          )}
        </div>
      )}
    </div>
  );
}

// Paragraph Block
function ParagraphBlockRenderer({
  block,
  readOnly,
  onUpdate,
}: {
  block: ParagraphBlock;
  readOnly?: boolean;
  onUpdate: (updatedBlock: Block) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({
      ...block,
      content: e.target.value,
    });
  };

  if (readOnly) {
    return <p className="mb-4">{block.content}</p>;
  }

  return (
    <div className="block-paragraph group">
      {isEditing ? (
        <div className="space-y-2">
          <Textarea
            value={block.content}
            onChange={handleContentChange}
            placeholder="Enter your content here..."
            rows={5}
            className="w-full"
          />
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <p
          className="mb-4 cursor-text"
          onClick={() => setIsEditing(true)}
        >
          {block.content}
        </p>
      )}
    </div>
  );
}

// Image Block
function ImageBlockRenderer({
  block,
  readOnly,
  onUpdate,
}: {
  block: ImageBlock;
  readOnly?: boolean;
  onUpdate: (updatedBlock: Block) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({
      ...block,
      url: e.target.value,
    });
  };

  const handleAltChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({
      ...block,
      alt: e.target.value,
    });
  };

  if (readOnly) {
    return (
      <div className="my-4">
        {block.url ? (
          <img
            src={block.url}
            alt={block.alt || ""}
            className="max-w-full h-auto rounded-md"
          />
        ) : (
          <div className="border-2 border-dashed rounded-md p-12 flex items-center justify-center text-gray-400">
            No image selected
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="block-image group my-4">
      {isEditing ? (
        <div className="space-y-2">
          <div className="grid gap-2">
            <Label htmlFor="image-url">Image URL</Label>
            <Input
              id="image-url"
              value={block.url}
              onChange={handleUrlChange}
              placeholder="https://example.com/image.jpg"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="image-alt">Alt Text</Label>
            <Input
              id="image-alt"
              value={block.alt}
              onChange={handleAltChange}
              placeholder="Descriptive text for the image"
            />
          </div>
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div onClick={() => setIsEditing(true)}>
          {block.url ? (
            <img
              src={block.url}
              alt={block.alt || ""}
              className="max-w-full h-auto rounded-md cursor-pointer"
            />
          ) : (
            <div className="border-2 border-dashed rounded-md p-12 flex items-center justify-center text-gray-400 cursor-pointer">
              Click to add an image
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Divider Block
function DividerBlockRenderer({
  block,
  readOnly,
}: {
  block: DividerBlock;
  readOnly?: boolean;
}) {
  return <Separator className="my-8" />;
}

// Button Block
function ButtonBlockRenderer({
  block,
  readOnly,
  onUpdate,
}: {
  block: ButtonBlock;
  readOnly?: boolean;
  onUpdate: (updatedBlock: Block) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({
      ...block,
      text: e.target.value,
    });
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({
      ...block,
      url: e.target.value,
    });
  };

  const handleVariantChange = (variant: string) => {
    onUpdate({
      ...block,
      variant: variant as any,
    });
  };

  const handleSizeChange = (size: string) => {
    onUpdate({
      ...block,
      size: size as any,
    });
  };

  if (readOnly) {
    return (
      <div className="my-4">
        <Button 
          variant={block.variant as any} 
          size={block.size}
          asChild
        >
          <a href={block.url}>{block.text}</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="block-button group my-4">
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid gap-2">
            <Label htmlFor="button-text">Button Text</Label>
            <Input
              id="button-text"
              value={block.text}
              onChange={handleTextChange}
              placeholder="Click Me"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="button-url">Button URL</Label>
            <Input
              id="button-url"
              value={block.url}
              onChange={handleUrlChange}
              placeholder="https://example.com"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="button-variant">Style</Label>
              <Select
                value={block.variant}
                onValueChange={handleVariantChange}
              >
                <SelectTrigger id="button-variant">
                  <SelectValue placeholder="Style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="primary">Primary</SelectItem>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="secondary">Secondary</SelectItem>
                  <SelectItem value="outline">Outline</SelectItem>
                  <SelectItem value="ghost">Ghost</SelectItem>
                  <SelectItem value="link">Link</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="button-size">Size</Label>
              <Select
                value={block.size}
                onValueChange={handleSizeChange}
              >
                <SelectTrigger id="button-size">
                  <SelectValue placeholder="Size" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sm">Small</SelectItem>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="lg">Large</SelectItem>
                  <SelectItem value="icon">Icon</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div onClick={() => setIsEditing(true)}>
          <Button 
            variant={block.variant as any} 
            size={block.size}
            className="cursor-pointer"
          >
            {block.text || "Button Text"}
          </Button>
        </div>
      )}
    </div>
  );
}

// Callout Block
function CalloutBlockRenderer({
  block,
  readOnly,
  onUpdate,
}: {
  block: CalloutBlock;
  readOnly?: boolean;
  onUpdate: (updatedBlock: Block) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({
      ...block,
      content: e.target.value,
    });
  };

  const handleVariantChange = (variant: string) => {
    onUpdate({
      ...block,
      variant: variant as "default" | "info" | "warning" | "success" | "error",
    });
  };

  const getCalloutStyles = () => {
    switch (block.variant) {
      case "info":
        return {
          icon: <Info className="h-5 w-5 text-blue-500" />,
          className: "bg-blue-50 border-blue-200 text-blue-800",
        };
      case "warning":
        return {
          icon: <AlertTriangle className="h-5 w-5 text-amber-500" />,
          className: "bg-amber-50 border-amber-200 text-amber-800",
        };
      case "success":
        return {
          icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
          className: "bg-green-50 border-green-200 text-green-800",
        };
      case "error":
        return {
          icon: <AlertCircle className="h-5 w-5 text-red-500" />,
          className: "bg-red-50 border-red-200 text-red-800",
        };
      default:
        return {
          icon: <Info className="h-5 w-5 text-gray-500" />,
          className: "bg-gray-50 border-gray-200 text-gray-800",
        };
    }
  };

  const { icon, className } = getCalloutStyles();

  if (readOnly) {
    return (
      <div
        className={cn(
          "my-4 p-4 border rounded-md flex gap-3",
          className
        )}
      >
        <div className="flex-shrink-0 pt-1">{icon}</div>
        <div>{block.content}</div>
      </div>
    );
  }

  return (
    <div className="block-callout group my-4">
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid gap-2">
            <Label htmlFor="callout-content">Callout Content</Label>
            <Textarea
              id="callout-content"
              value={block.content}
              onChange={handleContentChange}
              placeholder="Important information goes here..."
              rows={3}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="callout-variant">Callout Type</Label>
            <Select
              value={block.variant}
              onValueChange={handleVariantChange}
            >
              <SelectTrigger id="callout-variant">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div
          onClick={() => setIsEditing(true)}
          className={cn(
            "p-4 border rounded-md flex gap-3 cursor-pointer",
            className
          )}
        >
          <div className="flex-shrink-0 pt-1">{icon}</div>
          <div>{block.content}</div>
        </div>
      )}
    </div>
  );
}

// Minimal implementations for other block types - these can be expanded later
function ListBlockRenderer({
  block,
  readOnly,
  onUpdate
}: {
  block: ListBlock;
  readOnly?: boolean;
  onUpdate: (updatedBlock: Block) => void
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [currentItem, setCurrentItem] = useState("");

  const handleListTypeChange = (type: string) => {
    onUpdate({
      ...block,
      ordered: type === "ordered",
    });
  };

  const handleItemChange = (index: number, value: string) => {
    const newItems = [...block.items];
    newItems[index] = {
      id: newItems[index].id,
      content: value,
    };
    
    onUpdate({
      ...block,
      items: newItems,
    });
  };

  const handleAddItem = () => {
    if (!currentItem.trim()) return;
    
    onUpdate({
      ...block,
      items: [
        ...block.items, 
        {
          id: crypto.randomUUID(),
          content: currentItem.trim(),
        }
      ],
    });
    
    setCurrentItem("");
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...block.items];
    newItems.splice(index, 1);
    
    onUpdate({
      ...block,
      items: newItems,
    });
  };

  if (readOnly) {
    if (block.ordered) {
      return (
        <ol className="list-decimal pl-5 my-4 space-y-1">
          {block.items.map((item) => (
            <li key={item.id}>{item.content}</li>
          ))}
        </ol>
      );
    } else {
      return (
        <ul className="list-disc pl-5 my-4 space-y-1">
          {block.items.map((item) => (
            <li key={item.id}>{item.content}</li>
          ))}
        </ul>
      );
    }
  }

  return (
    <div className="block-list group my-4">
      {isEditing ? (
        <div className="space-y-3">
          <div className="flex justify-start mb-2">
            <div className="flex items-center space-x-4">
              <Label htmlFor="list-type">List Type</Label>
              <Select
                value={block.ordered ? "ordered" : "unordered"}
                onValueChange={handleListTypeChange}
              >
                <SelectTrigger id="list-type" className="w-36">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unordered">Bullet List</SelectItem>
                  <SelectItem value="ordered">Numbered List</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            {block.items.map((item, index) => (
              <div key={item.id} className="flex items-center gap-2">
                <Input
                  value={item.content}
                  onChange={(e) => handleItemChange(index, e.target.value)}
                  placeholder="List item text"
                  className="flex-1"
                />
                <Button
                  type="button" 
                  variant="outline" 
                  size="icon"
                  onClick={() => handleRemoveItem(index)}
                >
                  <span className="sr-only">Remove</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 6L6 18"></path>
                    <path d="M6 6l12 12"></path>
                  </svg>
                </Button>
              </div>
            ))}
          </div>

          <div className="flex items-end gap-2 mt-2">
            <div className="flex-1">
              <Label htmlFor="new-list-item">Add New Item</Label>
              <div className="flex items-center gap-2 mt-2">
                <Input
                  id="new-list-item"
                  value={currentItem}
                  onChange={(e) => setCurrentItem(e.target.value)}
                  placeholder="New list item"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddItem();
                    }
                  }}
                />
                <Button 
                  type="button" 
                  onClick={handleAddItem}
                  size="sm"
                >
                  Add
                </Button>
              </div>
            </div>
          </div>

          <Button type="button" size="sm" onClick={() => setIsEditing(false)} className="mt-2">
            Done
          </Button>
        </div>
      ) : (
        <div
          className="cursor-pointer hover:bg-gray-50 p-2 rounded-md transition-colors"
          onClick={() => setIsEditing(true)}
        >
          {block.ordered ? (
            <ol className="list-decimal pl-5 space-y-1">
              {block.items.length > 0 ? (
                block.items.map((item) => <li key={item.id}>{item.content}</li>)
              ) : (
                <li className="text-gray-400">Click to add numbered list items</li>
              )}
            </ol>
          ) : (
            <ul className="list-disc pl-5 space-y-1">
              {block.items.length > 0 ? (
                block.items.map((item) => <li key={item.id}>{item.content}</li>)
              ) : (
                <li className="text-gray-400">Click to add bullet list items</li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function QuoteBlockRenderer({
  block,
  readOnly,
  onUpdate
}: {
  block: QuoteBlock;
  readOnly?: boolean;
  onUpdate: (updatedBlock: Block) => void
}) {
  const [isEditing, setIsEditing] = useState(false);

  const handleQuoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({
      ...block,
      content: e.target.value,
    });
  };

  const handleCiteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({
      ...block,
      citation: e.target.value,
    });
  };

  if (readOnly) {
    return (
      <figure className="my-6">
        <blockquote className="border-l-4 border-gray-300 pl-4 py-2 my-2 text-lg italic">
          {block.content}
        </blockquote>
        {block.citation && (
          <figcaption className="text-sm text-gray-500">— {block.citation}</figcaption>
        )}
      </figure>
    );
  }

  return (
    <div className="block-quote group my-4">
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid gap-2">
            <Label htmlFor="quote-content">Quote</Label>
            <Textarea
              id="quote-content"
              value={block.content || ""}
              onChange={handleQuoteChange}
              placeholder="Enter the quote text..."
              rows={4}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="quote-cite">Citation (optional)</Label>
            <Input
              id="quote-cite"
              value={block.citation || ""}
              onChange={handleCiteChange}
              placeholder="Author or source"
            />
          </div>
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div
          className="cursor-pointer hover:bg-gray-50 rounded-md p-2 transition-colors"
          onClick={() => setIsEditing(true)}
        >
          <figure>
            <blockquote className="border-l-4 border-gray-300 pl-4 py-2 my-2 text-lg italic">
              {block.content || "Click to add a quote"}
            </blockquote>
            {block.citation && (
              <figcaption className="text-sm text-gray-500">— {block.citation}</figcaption>
            )}
          </figure>
        </div>
      )}
    </div>
  );
}

function SpacerBlockRenderer({ block, readOnly, onUpdate }: { block: SpacerBlock; readOnly?: boolean; onUpdate: (updatedBlock: Block) => void }) {
  return <div style={{ height: `${block.height}px` }} className="w-full"></div>;
}

function ColumnsBlockRenderer({ block, readOnly, onUpdate }: { block: ColumnsBlock; readOnly?: boolean; onUpdate: (updatedBlock: Block) => void }) {
  const [isEditing, setIsEditing] = useState(false);
  
  const getColumnClass = () => {
    switch (block.columnCount) {
      case 2:
        return "md:grid-cols-2";
      case 3:
        return "md:grid-cols-3";
      case 4:
        return "md:grid-cols-4";
      default:
        return "md:grid-cols-2";
    }
  };

  // Add a new column
  const addColumn = () => {
    if (block.columnCount >= 4) return; // Maximum 4 columns
    
    const newColumns = [...block.columns, {
      id: crypto.randomUUID(),
      content: []
    }];
    
    const newColumnCount = block.columnCount < 3 ? 
      (block.columnCount === 2 ? 3 : 2) : 
      4;
      
    onUpdate({
      ...block,
      columns: newColumns,
      columnCount: newColumnCount as 2 | 3 | 4
    });
  };
  
  // Remove a column
  const removeColumn = (columnId: string) => {
    if (block.columnCount <= 1) return; // Minimum 1 column
    
    const newColumns = block.columns.filter(col => col.id !== columnId);
    
    const newColumnCount = block.columnCount > 3 ? 
      3 : (block.columnCount > 2 ? 2 : 2);
      
    onUpdate({
      ...block,
      columns: newColumns,
      columnCount: newColumnCount as 2 | 3 | 4
    });
  };

  // Update column count
  const handleColumnCountChange = (count: string) => {
    const columnCount = parseInt(count);
    let columns = [...block.columns];
    
    // Add columns if needed
    while (columns.length < columnCount) {
      columns.push({
        id: crypto.randomUUID(),
        content: []
      });
    }
    
    // Remove columns if needed
    if (columns.length > columnCount) {
      columns = columns.slice(0, columnCount);
    }
    
    // Map the number to valid columnCount type
    let validColumnCount: 2 | 3 | 4;
    if (columnCount === 2) {
      validColumnCount = 2;
    } else if (columnCount === 3) {
      validColumnCount = 3;
    } else if (columnCount === 4) {
      validColumnCount = 4;
    } else {
      validColumnCount = 2; // Default to 2 columns for invalid values
    }
    
    onUpdate({
      ...block,
      columns,
      columnCount: validColumnCount
    });
  };

  if (readOnly) {
    return (
      <div
        className={cn(
          "my-6 grid gap-6 grid-cols-1",
          getColumnClass()
        )}
      >
        {block.columns.map((column) => (
          <div key={column.id} className="space-y-4">
            {column.content.map((nestedBlock) => (
              <BlockRenderer 
                key={nestedBlock.id} 
                block={nestedBlock}
                index={0}
                readOnly={true}
                onUpdate={() => {}}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }
  
  return (
    <div className="block-columns group my-6">
      {isEditing ? (
        <div className="space-y-4">
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="column-count">Column Layout</Label>
              <Select
                value={block.columnCount.toString()}
                onValueChange={handleColumnCountChange}
              >
                <SelectTrigger id="column-count" className="w-24">
                  <SelectValue placeholder="2" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 Column</SelectItem>
                  <SelectItem value="2">2 Columns</SelectItem>
                  <SelectItem value="3">3 Columns</SelectItem>
                  <SelectItem value="4">4 Columns</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div 
          className={cn(
            "border border-gray-200 rounded-md p-4",
            "cursor-pointer hover:border-gray-300"
          )}
          onClick={() => setIsEditing(true)}
        >
          <div className="flex items-center justify-between mb-4">
            <Badge variant="outline">
              {block.columnCount} Column Layout
            </Badge>
            <Button size="sm" variant="ghost" onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}>
              Edit Layout
            </Button>
          </div>
          
          <div className={cn(
            "grid gap-6 grid-cols-1",
            getColumnClass()
          )}>
            {block.columns.map((column, columnIndex) => (
              <div key={column.id} className="space-y-4 border border-dashed border-gray-200 rounded-md p-4">
                <div className="text-center text-muted-foreground text-sm mb-2">
                  Column {columnIndex + 1}
                </div>
                {column.content.length > 0 ? (
                  column.content.map((nestedBlock) => (
                    <BlockRenderer 
                      key={nestedBlock.id} 
                      block={nestedBlock}
                      index={0}
                      readOnly={false}
                      onUpdate={() => {}}
                    />
                  ))
                ) : (
                  <div className="text-center p-4 text-muted-foreground">
                    Empty column. Add content by clicking "Add Block".
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>  
      )}
    </div>
  );
}

function EmbedBlockRenderer({ 
  block, 
  readOnly, 
  onUpdate 
}: { 
  block: EmbedBlock; 
  readOnly?: boolean; 
  onUpdate: (updatedBlock: Block) => void 
}) {
  const [isEditing, setIsEditing] = useState(false);
  
  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({
      ...block,
      url: e.target.value,
    });
  };
  
  const handleEmbedTypeChange = (value: string) => {
    onUpdate({
      ...block,
      embedType: value as "youtube" | "vimeo" | "twitter" | "instagram" | "other",
    });
  };
  
  const handleAspectRatioChange = (value: string) => {
    onUpdate({
      ...block,
      aspectRatio: value as "16:9" | "4:3" | "1:1" | "auto",
    });
  };
  
  // Function to render the embedded content
  const renderEmbed = () => {
    if (!block.url) return null;
    
    switch (block.embedType) {
      case "youtube":
        // Extract YouTube video ID from URL
        const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
        const youtubeMatch = block.url.match(youtubeRegex);
        const youtubeId = youtubeMatch ? youtubeMatch[1] : null;
        
        if (!youtubeId) return <div className="text-red-500">Invalid YouTube URL</div>;
        
        return (
          <div className={`relative ${getAspectRatioClass(block.aspectRatio)}`}>
            <iframe
              src={`https://www.youtube.com/embed/${youtubeId}`}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute top-0 left-0 w-full h-full"
            ></iframe>
          </div>
        );
        
      case "vimeo":
        // Extract Vimeo video ID from URL
        const vimeoRegex = /(?:vimeo\.com\/(?:video\/)?)([0-9]+)/;
        const vimeoMatch = block.url.match(vimeoRegex);
        const vimeoId = vimeoMatch ? vimeoMatch[1] : null;
        
        if (!vimeoId) return <div className="text-red-500">Invalid Vimeo URL</div>;
        
        return (
          <div className={`relative ${getAspectRatioClass(block.aspectRatio)}`}>
            <iframe
              src={`https://player.vimeo.com/video/${vimeoId}`}
              frameBorder="0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="absolute top-0 left-0 w-full h-full"
            ></iframe>
          </div>
        );
        
      case "twitter":
        return (
          <div className="border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-gray-500">Twitter embed preview (will display correctly on the live page)</p>
            <a href={block.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">
              {block.url}
            </a>
          </div>
        );
        
      case "instagram":
        return (
          <div className="border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-gray-500">Instagram embed preview (will display correctly on the live page)</p>
            <a href={block.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">
              {block.url}
            </a>
          </div>
        );
        
      case "other":
      default:
        return (
          <div className="border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-gray-500">Embedded content</p>
            <a href={block.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">
              {block.url}
            </a>
          </div>
        );
    }
  };
  
  // Helper function to get the CSS class for aspect ratio
  const getAspectRatioClass = (aspectRatio?: string) => {
    switch (aspectRatio) {
      case "16:9":
        return "aspect-w-16 aspect-h-9";
      case "4:3":
        return "aspect-w-4 aspect-h-3";
      case "1:1":
        return "aspect-w-1 aspect-h-1";
      case "auto":
      default:
        return "";
    }
  };
  
  if (readOnly) {
    return (
      <div className="my-4">
        {renderEmbed()}
      </div>
    );
  }
  
  return (
    <div className="block-embed group my-4">
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid gap-2">
            <Label htmlFor="embed-url">URL</Label>
            <Input
              id="embed-url"
              value={block.url || ""}
              onChange={handleUrlChange}
              placeholder="https://youtube.com/watch?v=..."
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="embed-type">Embed Type</Label>
            <Select
              value={block.embedType}
              onValueChange={handleEmbedTypeChange}
            >
              <SelectTrigger id="embed-type">
                <SelectValue placeholder="Select embed type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="youtube">YouTube</SelectItem>
                <SelectItem value="vimeo">Vimeo</SelectItem>
                <SelectItem value="twitter">Twitter</SelectItem>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="aspect-ratio">Aspect Ratio</Label>
            <Select
              value={block.aspectRatio || "16:9"}
              onValueChange={handleAspectRatioChange}
            >
              <SelectTrigger id="aspect-ratio">
                <SelectValue placeholder="Select aspect ratio" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="16:9">16:9 (Widescreen)</SelectItem>
                <SelectItem value="4:3">4:3 (Standard)</SelectItem>
                <SelectItem value="1:1">1:1 (Square)</SelectItem>
                <SelectItem value="auto">Auto</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="pt-2">
            <h3 className="text-sm font-medium mb-2">Preview</h3>
            {renderEmbed()}
          </div>
          
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div
          className="cursor-pointer border border-gray-200 rounded p-2 hover:bg-gray-50 transition-colors"
          onClick={() => setIsEditing(true)}
        >
          {block.url ? (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Embedded Content</span>
                <Badge variant="outline" className="text-xs">
                  {block.embedType}
                </Badge>
              </div>
              {renderEmbed()}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <div className="mb-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-2 text-gray-400">
                  <rect width="18" height="14" x="3" y="5" rx="2" />
                  <path d="m10 9 5 3-5 3z" />
                </svg>
              </div>
              <p>Click to add embedded content</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TableBlockRenderer({ 
  block, 
  readOnly, 
  onUpdate 
}: { 
  block: TableBlock; 
  readOnly?: boolean; 
  onUpdate: (updatedBlock: Block) => void 
}) {
  const [isEditing, setIsEditing] = useState(false);
  
  // Handle cell value change
  const handleCellChange = (rowIndex: number, colIndex: number, value: string) => {
    const newData = [...block.data];
    
    // Ensure the row exists
    if (!newData[rowIndex]) {
      newData[rowIndex] = Array(block.cols).fill("");
    }
    
    // Update the cell value
    newData[rowIndex][colIndex] = value;
    
    // Update the block
    onUpdate({
      ...block,
      data: newData,
    });
  };
  
  // Toggle header row
  const toggleHeader = () => {
    onUpdate({
      ...block,
      hasHeader: !block.hasHeader,
    });
  };
  
  // Add a new row
  const addRow = () => {
    const newData = [...block.data];
    newData.push(Array(block.cols).fill(""));
    
    onUpdate({
      ...block,
      data: newData,
      rows: block.rows + 1,
    });
  };
  
  // Add a new column
  const addColumn = () => {
    const newData = block.data.map(row => {
      const newRow = [...row];
      newRow.push("");
      return newRow;
    });
    
    onUpdate({
      ...block,
      data: newData,
      cols: block.cols + 1,
    });
  };
  
  // Remove a row
  const removeRow = (rowIndex: number) => {
    if (block.rows <= 1) return; // Prevent removing the last row
    
    const newData = block.data.filter((_, index) => index !== rowIndex);
    
    onUpdate({
      ...block,
      data: newData,
      rows: block.rows - 1,
    });
  };
  
  // Remove a column
  const removeColumn = (colIndex: number) => {
    if (block.cols <= 1) return; // Prevent removing the last column
    
    const newData = block.data.map(row => {
      return row.filter((_, index) => index !== colIndex);
    });
    
    onUpdate({
      ...block,
      data: newData,
      cols: block.cols - 1,
    });
  };
  
  // Ensure data is initialized with proper dimensions
  const ensureDataDimensions = () => {
    if (!block.data || !block.data.length) {
      const initialData: string[][] = [];
      
      for (let i = 0; i < block.rows; i++) {
        initialData.push(Array(block.cols).fill(""));
      }
      
      onUpdate({
        ...block,
        data: initialData,
      });
      
      return initialData;
    }
    
    return block.data;
  };
  
  // Get table data with proper dimensions
  const tableData = ensureDataDimensions();
  
  if (readOnly) {
    return (
      <div className="my-4 overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg">
          {block.hasHeader && tableData.length > 0 && (
            <thead className="bg-gray-50">
              <tr>
                {tableData[0].map((cell, colIndex) => (
                  <th 
                    key={colIndex}
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200 last:border-r-0"
                  >
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="bg-white divide-y divide-gray-200">
            {tableData.slice(block.hasHeader ? 1 : 0).map((row, rowIndex) => (
              <tr key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                {row.map((cell, colIndex) => (
                  <td 
                    key={colIndex}
                    className="px-6 py-4 whitespace-normal text-sm text-gray-500 border-r border-gray-200 last:border-r-0"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  
  return (
    <div className="block-table group my-4">
      {isEditing ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="has-header" 
                checked={block.hasHeader}
                onCheckedChange={toggleHeader}
              />
              <Label htmlFor="has-header">Header Row</Label>
            </div>
            <div className="flex space-x-2">
              <Button size="sm" onClick={addRow} type="button">
                Add Row
              </Button>
              <Button size="sm" onClick={addColumn} type="button">
                Add Column
              </Button>
            </div>
          </div>
          
          <div className="overflow-x-auto border border-gray-200 rounded-lg p-2">
            <table className="min-w-full divide-y divide-gray-200">
              <tbody className="divide-y divide-gray-200">
                {tableData.map((row, rowIndex) => (
                  <tr key={rowIndex} className={rowIndex === 0 && block.hasHeader ? 'bg-gray-50' : ''}>
                    {row.map((cell, colIndex) => (
                      <td key={colIndex} className="p-1 border-r border-gray-200 last:border-r-0">
                        <div className="flex">
                          <Input
                            value={cell}
                            onChange={(e) => handleCellChange(rowIndex, colIndex, e.target.value)}
                            className={rowIndex === 0 && block.hasHeader ? 'font-medium' : ''}
                            placeholder={`Cell ${rowIndex+1},${colIndex+1}`}
                          />
                          {colIndex === row.length - 1 && row.length > 1 && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="ml-1 h-9 w-9" 
                              onClick={() => removeColumn(colIndex)}
                              type="button"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                              </svg>
                            </Button>
                          )}
                        </div>
                      </td>
                    ))}
                    {tableData.length > 1 && (
                      <td className="w-10 p-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-9 w-9" 
                          onClick={() => removeRow(rowIndex)}
                          type="button"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6L6 18"></path>
                            <path d="M6 6l12 12"></path>
                          </svg>
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div
          className="cursor-pointer border border-gray-200 rounded-lg p-2 hover:bg-gray-50 transition-colors"
          onClick={() => setIsEditing(true)}
        >
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Table</span>
            <div className="text-xs text-gray-500">
              {block.rows} × {block.cols}
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              {block.hasHeader && tableData.length > 0 && (
                <thead className="bg-gray-50">
                  <tr>
                    {tableData[0].map((cell, colIndex) => (
                      <th 
                        key={colIndex}
                        scope="col"
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200 last:border-r-0"
                      >
                        {cell || `Header ${colIndex+1}`}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="bg-white divide-y divide-gray-200">
                {tableData.slice(block.hasHeader ? 1 : 0).map((row, rowIndex) => (
                  <tr key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    {row.map((cell, colIndex) => (
                      <td 
                        key={colIndex}
                        className="px-6 py-4 whitespace-normal text-sm text-gray-500 border-r border-gray-200 last:border-r-0"
                      >
                        {cell || `Cell ${rowIndex+1},${colIndex+1}`}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function CodeBlockRenderer({ 
  block, 
  readOnly, 
  onUpdate 
}: { 
  block: CodeBlock; 
  readOnly?: boolean; 
  onUpdate: (updatedBlock: Block) => void 
}) {
  const [isEditing, setIsEditing] = useState(false);

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({
      ...block,
      code: e.target.value,
    });
  };

  const handleLanguageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({
      ...block,
      language: e.target.value,
    });
  };

  if (readOnly) {
    return (
      <div className="my-4">
        <div className="bg-gray-800 text-gray-100 rounded-md p-1">
          <div className="flex items-center justify-between px-4 py-1 border-b border-gray-700">
            <div className="text-xs text-gray-400">
              {block.language || "plaintext"}
            </div>
          </div>
          <pre className="p-4 overflow-x-auto">
            <code>{block.code}</code>
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="block-code group my-4">
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid gap-2">
            <Label htmlFor="code-language">Language</Label>
            <Input
              id="code-language"
              value={block.language || ""}
              onChange={handleLanguageChange}
              placeholder="javascript, typescript, css, html, etc."
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="code-content">Code</Label>
            <Textarea
              id="code-content"
              value={block.code || ""}
              onChange={handleCodeChange}
              placeholder="Enter your code here..."
              rows={6}
              className="font-mono"
            />
          </div>
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div
          className="cursor-pointer"
          onClick={() => setIsEditing(true)}
        >
          <div className="bg-gray-800 text-gray-100 rounded-md p-1">
            <div className="flex items-center justify-between px-4 py-1 border-b border-gray-700">
              <div className="text-xs text-gray-400">
                {block.language || "plaintext"}
              </div>
            </div>
            <pre className="p-4 overflow-x-auto">
              <code>{block.code}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function HtmlBlockRenderer({ 
  block, 
  readOnly, 
  onUpdate 
}: { 
  block: HtmlBlock; 
  readOnly?: boolean; 
  onUpdate: (updatedBlock: Block) => void 
}) {
  const [isEditing, setIsEditing] = useState(false);

  const handleHtmlChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({
      ...block,
      html: e.target.value,
    });
  };

  // Create a div with dangerouslySetInnerHTML for displaying HTML content
  const renderHtml = () => {
    return { __html: block.html || "" };
  };

  if (readOnly) {
    return (
      <div className="my-4">
        <div
          className="html-content border border-gray-200 rounded-md p-4"
          dangerouslySetInnerHTML={renderHtml()}
        />
      </div>
    );
  }

  return (
    <div className="block-html group my-4">
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid gap-2">
            <Label htmlFor="html-content">HTML Content</Label>
            <Textarea
              id="html-content"
              value={block.html || ""}
              onChange={handleHtmlChange}
              placeholder="<div>Your HTML content here</div>"
              rows={8}
              className="font-mono"
            />
          </div>
          <Button size="sm" onClick={() => setIsEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div className="cursor-pointer" onClick={() => setIsEditing(true)}>
          <div className="border border-gray-200 rounded-md overflow-hidden">
            <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
              <span className="text-sm font-medium">HTML</span>
              <Badge variant="outline" className="text-xs">Click to edit</Badge>
            </div>
            <div 
              className="p-4 bg-white html-preview"
              dangerouslySetInnerHTML={renderHtml()} 
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function BlockRenderer({ block, index, readOnly = false, onUpdate }: BlockRendererProps) {
  const handleUpdate = (updatedBlock: Block) => {
    onUpdate(index, updatedBlock);
  };

  switch (block.type) {
    case "heading":
      return (
        <HeadingBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "paragraph":
      return (
        <ParagraphBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "image":
      return (
        <ImageBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "divider":
      return <DividerBlockRenderer block={block} readOnly={readOnly} />;
    case "button":
      return (
        <ButtonBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "callout":
      return (
        <CalloutBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "list":
      return (
        <ListBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "quote":
      return (
        <QuoteBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "spacer":
      return (
        <SpacerBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "columns":
      return (
        <ColumnsBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "embed":
      return (
        <EmbedBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "table":
      return (
        <TableBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "code":
      return (
        <CodeBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    case "html":
      return (
        <HtmlBlockRenderer
          block={block}
          readOnly={readOnly}
          onUpdate={handleUpdate}
        />
      );
    default:
      return <div>Unknown block type</div>;
  }
}