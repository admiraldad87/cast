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
                  <SelectItem value="md">Medium</SelectItem>
                  <SelectItem value="lg">Large</SelectItem>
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
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={item}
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
          {block.listType === "ordered" ? (
            <ol className="list-decimal pl-5 space-y-1">
              {block.items.length > 0 ? (
                block.items.map((item, i) => <li key={i}>{item}</li>)
              ) : (
                <li className="text-gray-400">Click to add numbered list items</li>
              )}
            </ol>
          ) : (
            <ul className="list-disc pl-5 space-y-1">
              {block.items.length > 0 ? (
                block.items.map((item, i) => <li key={i}>{item}</li>)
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
  return <div className="my-4">Columns block (implementation pending)</div>;
}

function EmbedBlockRenderer({ block, readOnly, onUpdate }: { block: EmbedBlock; readOnly?: boolean; onUpdate: (updatedBlock: Block) => void }) {
  return <div className="my-4">Embed block (implementation pending)</div>;
}

function TableBlockRenderer({ block, readOnly, onUpdate }: { block: TableBlock; readOnly?: boolean; onUpdate: (updatedBlock: Block) => void }) {
  return <div className="my-4">Table block (implementation pending)</div>;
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