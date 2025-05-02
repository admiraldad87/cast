import React from 'react';
import { 
  Block, 
  BlockType,
  HeadingBlock,
  ParagraphBlock,
  ImageBlock,
  QuoteBlock,
  ButtonBlock,
  DividerBlock,
  SpacerBlock,
  ListBlock,
  CodeBlock,
  HeadingLevel,
  TextAlignment
} from './types';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface BlockRendererProps {
  block: Block;
  onChange: (block: Block) => void;
  readOnly?: boolean;
}

export function BlockRenderer({ block, onChange, readOnly = false }: BlockRendererProps) {
  const updateBlock = (partial: Partial<Block>) => {
    onChange({ ...block, ...partial });
  };

  // Function to render by block type
  switch (block.type) {
    case BlockType.HEADING:
      return (
        <HeadingBlockEditor
          block={block as HeadingBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    case BlockType.PARAGRAPH:
      return (
        <ParagraphBlockEditor
          block={block as ParagraphBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    case BlockType.IMAGE:
      return (
        <ImageBlockEditor
          block={block as ImageBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    case BlockType.QUOTE:
      return (
        <QuoteBlockEditor
          block={block as QuoteBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    case BlockType.BUTTON:
      return (
        <ButtonBlockEditor
          block={block as ButtonBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    case BlockType.DIVIDER:
      return (
        <DividerBlockEditor
          block={block as DividerBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    case BlockType.SPACER:
      return (
        <SpacerBlockEditor
          block={block as SpacerBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    case BlockType.LIST:
      return (
        <ListBlockEditor
          block={block as ListBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    case BlockType.CODE:
      return (
        <CodeBlockEditor
          block={block as CodeBlock}
          onChange={updateBlock}
          readOnly={readOnly}
        />
      );
    
    default:
      return (
        <div className="p-4 border rounded bg-muted/20">
          <div className="text-sm text-muted-foreground">
            {block.type} editor not implemented yet
          </div>
        </div>
      );
  }
}

// Block-specific Editors

function HeadingBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: HeadingBlock;
  onChange: (partial: Partial<HeadingBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    const HeadingTag = block.level as keyof JSX.IntrinsicElements;
    return (
      <HeadingTag className={cn("mb-3", 
        block.alignment === TextAlignment.CENTER && "text-center",
        block.alignment === TextAlignment.RIGHT && "text-right",
        block.alignment === TextAlignment.JUSTIFY && "text-justify",
      )}>
        {block.content}
      </HeadingTag>
    );
  }

  return (
    <div className="space-y-2 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="flex items-center space-x-2 mb-2">
        <Label>Heading Level</Label>
        <Select
          value={block.level}
          onValueChange={(value) => onChange({ level: value as HeadingLevel })}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Select level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={HeadingLevel.H1}>H1</SelectItem>
            <SelectItem value={HeadingLevel.H2}>H2</SelectItem>
            <SelectItem value={HeadingLevel.H3}>H3</SelectItem>
            <SelectItem value={HeadingLevel.H4}>H4</SelectItem>
            <SelectItem value={HeadingLevel.H5}>H5</SelectItem>
            <SelectItem value={HeadingLevel.H6}>H6</SelectItem>
          </SelectContent>
        </Select>

        <Label>Alignment</Label>
        <Select
          value={block.alignment}
          onValueChange={(value) => onChange({ alignment: value as TextAlignment })}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Select alignment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TextAlignment.LEFT}>Left</SelectItem>
            <SelectItem value={TextAlignment.CENTER}>Center</SelectItem>
            <SelectItem value={TextAlignment.RIGHT}>Right</SelectItem>
            <SelectItem value={TextAlignment.JUSTIFY}>Justify</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Input
        value={block.content}
        onChange={(e) => onChange({ content: e.target.value })}
        className={cn(
          block.level === HeadingLevel.H1 && "text-4xl font-extrabold",
          block.level === HeadingLevel.H2 && "text-3xl font-bold",
          block.level === HeadingLevel.H3 && "text-2xl font-bold",
          block.level === HeadingLevel.H4 && "text-xl font-bold",
          block.level === HeadingLevel.H5 && "text-lg font-semibold",
          block.level === HeadingLevel.H6 && "text-base font-semibold",
          block.alignment === TextAlignment.CENTER && "text-center",
          block.alignment === TextAlignment.RIGHT && "text-right",
          block.alignment === TextAlignment.JUSTIFY && "text-justify",
        )}
        placeholder="Enter heading text..."
      />
    </div>
  );
}

function ParagraphBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: ParagraphBlock;
  onChange: (partial: Partial<ParagraphBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    return (
      <p className={cn(
        "mb-4",
        block.alignment === TextAlignment.CENTER && "text-center",
        block.alignment === TextAlignment.RIGHT && "text-right",
        block.alignment === TextAlignment.JUSTIFY && "text-justify",
      )}>
        {block.content}
      </p>
    );
  }

  return (
    <div className="space-y-2 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="flex items-center space-x-2 mb-2">
        <Label>Alignment</Label>
        <Select
          value={block.alignment}
          onValueChange={(value) => onChange({ alignment: value as TextAlignment })}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Select alignment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TextAlignment.LEFT}>Left</SelectItem>
            <SelectItem value={TextAlignment.CENTER}>Center</SelectItem>
            <SelectItem value={TextAlignment.RIGHT}>Right</SelectItem>
            <SelectItem value={TextAlignment.JUSTIFY}>Justify</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Textarea
        value={block.content}
        onChange={(e) => onChange({ content: e.target.value })}
        className={cn(
          "min-h-[100px]",
          block.alignment === TextAlignment.CENTER && "text-center",
          block.alignment === TextAlignment.RIGHT && "text-right",
          block.alignment === TextAlignment.JUSTIFY && "text-justify",
        )}
        placeholder="Enter paragraph text..."
      />
    </div>
  );
}

function ImageBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: ImageBlock;
  onChange: (partial: Partial<ImageBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    return (
      <figure className={cn(
        "mb-4",
        block.alignment === TextAlignment.CENTER && "text-center",
        block.alignment === TextAlignment.RIGHT && "text-right",
      )}>
        {block.src ? (
          <img 
            src={block.src} 
            alt={block.alt} 
            className="max-w-full rounded-md"
          />
        ) : (
          <div className="bg-muted h-40 flex items-center justify-center rounded-md">
            <span className="text-muted-foreground">No image source provided</span>
          </div>
        )}
        {block.caption && (
          <figcaption className="text-sm text-muted-foreground mt-2">{block.caption}</figcaption>
        )}
      </figure>
    );
  }

  return (
    <div className="space-y-4 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="image-src">Image URL</Label>
          <Input
            id="image-src"
            value={block.src}
            onChange={(e) => onChange({ src: e.target.value })}
            placeholder="Enter image URL..."
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="image-alt">Alt Text</Label>
          <Input
            id="image-alt"
            value={block.alt}
            onChange={(e) => onChange({ alt: e.target.value })}
            placeholder="Describe the image for accessibility..."
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="image-caption">Caption (optional)</Label>
        <Input
          id="image-caption"
          value={block.caption || ''}
          onChange={(e) => onChange({ caption: e.target.value })}
          placeholder="Enter image caption..."
        />
      </div>

      <div className="space-y-2">
        <Label>Alignment</Label>
        <Select
          value={block.alignment}
          onValueChange={(value) => onChange({ alignment: value as TextAlignment })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select alignment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TextAlignment.LEFT}>Left</SelectItem>
            <SelectItem value={TextAlignment.CENTER}>Center</SelectItem>
            <SelectItem value={TextAlignment.RIGHT}>Right</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4">
        {block.src ? (
          <img 
            src={block.src} 
            alt={block.alt} 
            className="max-w-full max-h-[300px] rounded-md" 
          />
        ) : (
          <div className="bg-muted h-40 flex items-center justify-center rounded-md">
            <span className="text-muted-foreground">No image source provided</span>
          </div>
        )}
        {block.caption && (
          <div className="text-sm text-muted-foreground mt-2">{block.caption}</div>
        )}
      </div>
    </div>
  );
}

function QuoteBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: QuoteBlock;
  onChange: (partial: Partial<QuoteBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    return (
      <blockquote className={cn(
        "border-l-4 border-primary pl-4 py-2 my-4",
        block.alignment === TextAlignment.CENTER && "text-center",
        block.alignment === TextAlignment.RIGHT && "text-right",
        block.alignment === TextAlignment.JUSTIFY && "text-justify",
      )}>
        <p>{block.content}</p>
        {block.citation && <cite className="block mt-2 text-sm">— {block.citation}</cite>}
      </blockquote>
    );
  }

  return (
    <div className="space-y-4 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="space-y-2">
        <Label htmlFor="quote-content">Quote Content</Label>
        <Textarea
          id="quote-content"
          value={block.content}
          onChange={(e) => onChange({ content: e.target.value })}
          placeholder="Enter quote text..."
          className="min-h-[100px]"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="quote-citation">Citation (optional)</Label>
        <Input
          id="quote-citation"
          value={block.citation || ''}
          onChange={(e) => onChange({ citation: e.target.value })}
          placeholder="Enter citation..."
        />
      </div>

      <div className="space-y-2">
        <Label>Alignment</Label>
        <Select
          value={block.alignment}
          onValueChange={(value) => onChange({ alignment: value as TextAlignment })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select alignment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TextAlignment.LEFT}>Left</SelectItem>
            <SelectItem value={TextAlignment.CENTER}>Center</SelectItem>
            <SelectItem value={TextAlignment.RIGHT}>Right</SelectItem>
            <SelectItem value={TextAlignment.JUSTIFY}>Justify</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 border-l-4 border-primary pl-4 py-2">
        <p>{block.content}</p>
        {block.citation && <cite className="block mt-2 text-sm">— {block.citation}</cite>}
      </div>
    </div>
  );
}

function ButtonBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: ButtonBlock;
  onChange: (partial: Partial<ButtonBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    return (
      <div className={cn(
        "my-4",
        block.alignment === TextAlignment.CENTER && "text-center",
        block.alignment === TextAlignment.RIGHT && "text-right",
      )}>
        <Button
          variant={block.variant as any}
          size={block.size as any}
          asChild
        >
          <a href={block.url} target="_blank" rel="noopener noreferrer">
            {block.text}
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="button-text">Button Text</Label>
          <Input
            id="button-text"
            value={block.text}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder="Enter button text..."
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="button-url">Button URL</Label>
          <Input
            id="button-url"
            value={block.url}
            onChange={(e) => onChange({ url: e.target.value })}
            placeholder="Enter URL..."
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Variant</Label>
          <Select
            value={block.variant}
            onValueChange={(value: any) => onChange({ variant: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select variant" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="primary">Primary</SelectItem>
              <SelectItem value="secondary">Secondary</SelectItem>
              <SelectItem value="outline">Outline</SelectItem>
              <SelectItem value="ghost">Ghost</SelectItem>
              <SelectItem value="link">Link</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Size</Label>
          <Select
            value={block.size}
            onValueChange={(value: any) => onChange({ size: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sm">Small</SelectItem>
              <SelectItem value="md">Medium</SelectItem>
              <SelectItem value="lg">Large</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Alignment</Label>
        <Select
          value={block.alignment}
          onValueChange={(value) => onChange({ alignment: value as TextAlignment })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select alignment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TextAlignment.LEFT}>Left</SelectItem>
            <SelectItem value={TextAlignment.CENTER}>Center</SelectItem>
            <SelectItem value={TextAlignment.RIGHT}>Right</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className={cn(
        "mt-4",
        block.alignment === TextAlignment.CENTER && "text-center",
        block.alignment === TextAlignment.RIGHT && "text-right",
      )}>
        <Button
          variant={block.variant as any}
          size={block.size as any}
          onClick={(e) => e.preventDefault()}
        >
          {block.text || 'Button'}
        </Button>
      </div>
    </div>
  );
}

function DividerBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: DividerBlock;
  onChange: (partial: Partial<DividerBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    return (
      <hr 
        className={cn(
          "my-6",
          block.style === "dashed" && "border-dashed",
          block.style === "dotted" && "border-dotted",
        )}
        style={{
          borderWidth: `${block.thickness}px`,
          borderColor: block.color || undefined,
        }}
      />
    );
  }

  return (
    <div className="space-y-4 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Style</Label>
          <Select
            value={block.style}
            onValueChange={(value: any) => onChange({ style: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solid">Solid</SelectItem>
              <SelectItem value="dashed">Dashed</SelectItem>
              <SelectItem value="dotted">Dotted</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="divider-thickness">Thickness (px)</Label>
          <Input
            id="divider-thickness"
            type="number"
            min="1"
            max="10"
            value={block.thickness}
            onChange={(e) => onChange({ thickness: parseInt(e.target.value) })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="divider-color">Color (optional)</Label>
        <div className="flex gap-2">
          <Input
            id="divider-color"
            type="color"
            value={block.color || '#000000'}
            onChange={(e) => onChange({ color: e.target.value })}
            className="w-12 p-1 h-10"
          />
          <Input
            value={block.color || ''}
            onChange={(e) => onChange({ color: e.target.value })}
            placeholder="Enter hex color or leave blank for default"
          />
        </div>
      </div>

      <hr 
        className={cn(
          "my-4",
          block.style === "dashed" && "border-dashed",
          block.style === "dotted" && "border-dotted",
        )}
        style={{
          borderWidth: `${block.thickness}px`,
          borderColor: block.color || undefined,
        }}
      />
    </div>
  );
}

function SpacerBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: SpacerBlock;
  onChange: (partial: Partial<SpacerBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    return (
      <div style={{ height: `${block.height}px` }} />
    );
  }

  return (
    <div className="space-y-4 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="space-y-2">
        <Label htmlFor="spacer-height">Height (px)</Label>
        <Input
          id="spacer-height"
          type="number"
          min="1"
          max="200"
          value={block.height}
          onChange={(e) => onChange({ height: parseInt(e.target.value) })}
        />
      </div>

      <div className="bg-muted/30 border border-dashed border-muted-foreground/30 rounded flex items-center justify-center text-muted-foreground text-sm" style={{ height: `${block.height}px` }}>
        Spacer: {block.height}px
      </div>
    </div>
  );
}

function ListBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: ListBlock;
  onChange: (partial: Partial<ListBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    if (block.listType === 'ordered') {
      return (
        <ol className="list-decimal pl-6 my-4 space-y-1">
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ol>
      );
    } else {
      return (
        <ul className="list-disc pl-6 my-4 space-y-1">
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    }
  }

  const handleItemChange = (index: number, value: string) => {
    const newItems = [...block.items];
    newItems[index] = value;
    onChange({ items: newItems });
  };

  const handleAddItem = () => {
    onChange({ items: [...block.items, ''] });
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...block.items];
    newItems.splice(index, 1);
    onChange({ items: newItems });
  };

  return (
    <div className="space-y-4 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="flex justify-between">
        <div className="space-y-2 w-48">
          <Label>List Type</Label>
          <Select
            value={block.listType}
            onValueChange={(value) => onChange({ listType: value as 'ordered' | 'unordered' })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select list type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ordered">Ordered</SelectItem>
              <SelectItem value="unordered">Unordered</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button variant="outline" size="sm" onClick={handleAddItem}>
          Add Item
        </Button>
      </div>

      <div className="space-y-2">
        {block.items.map((item, index) => (
          <div key={index} className="flex gap-2">
            <div className="w-8 flex-shrink-0 flex items-center justify-center">
              {block.listType === 'ordered' ? (index + 1 + '.') : '•'}
            </div>
            <Input
              value={item}
              onChange={(e) => handleItemChange(index, e.target.value)}
              placeholder="Enter list item text..."
              className="flex-grow"
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleRemoveItem(index)}
              className="h-10 w-10 text-destructive"
            >
              ×
            </Button>
          </div>
        ))}
      </div>

      <div className="pt-2">
        <Label>Preview</Label>
        <div className="mt-2 p-3 bg-muted/20 rounded">
          {block.listType === 'ordered' ? (
            <ol className="list-decimal pl-6 space-y-1">
              {block.items.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ol>
          ) : (
            <ul className="list-disc pl-6 space-y-1">
              {block.items.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function CodeBlockEditor({ 
  block, 
  onChange, 
  readOnly 
}: {
  block: CodeBlock;
  onChange: (partial: Partial<CodeBlock>) => void;
  readOnly: boolean;
}) {
  if (readOnly) {
    return (
      <pre className="bg-muted p-4 rounded-md overflow-x-auto my-4">
        <code>{block.content}</code>
      </pre>
    );
  }

  return (
    <div className="space-y-4 p-4 rounded border border-dashed border-muted hover:border-muted-foreground/50 transition-colors">
      <div className="space-y-2">
        <Label>Language</Label>
        <Select
          value={block.language}
          onValueChange={(value) => onChange({ language: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="javascript">JavaScript</SelectItem>
            <SelectItem value="typescript">TypeScript</SelectItem>
            <SelectItem value="html">HTML</SelectItem>
            <SelectItem value="css">CSS</SelectItem>
            <SelectItem value="json">JSON</SelectItem>
            <SelectItem value="python">Python</SelectItem>
            <SelectItem value="bash">Bash</SelectItem>
            <SelectItem value="sql">SQL</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="code-content">Code</Label>
        <Textarea
          id="code-content"
          value={block.content}
          onChange={(e) => onChange({ content: e.target.value })}
          placeholder="Enter code..."
          className="font-mono min-h-[150px]"
        />
      </div>

      <div className="pt-2">
        <Label>Preview</Label>
        <pre className="mt-2 bg-muted p-4 rounded-md overflow-x-auto">
          <code>{block.content}</code>
        </pre>
      </div>
    </div>
  );
}