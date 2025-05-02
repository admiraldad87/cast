import React from 'react';
import { 
  ContentBlock, 
  BlockType, 
  HeadingBlock, 
  ParagraphBlock,
  ImageBlock,
  ButtonBlock,
  DividerBlock,
  ListBlock,
  ColumnBlock,
  CodeBlock,
  QuoteBlock,
  SpacerBlock,
  HtmlBlock,
  EmbedBlock
} from './types';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface BlockRendererProps {
  block: ContentBlock;
  className?: string;
}

const HeadingRenderer = ({ block }: { block: HeadingBlock }) => {
  const { content, level, id } = block;
  
  switch (level) {
    case 1:
      return <h1 id={id} className="scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl">{content}</h1>;
    case 2:
      return <h2 id={id} className="scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0">{content}</h2>;
    case 3:
      return <h3 id={id} className="scroll-m-20 text-2xl font-semibold tracking-tight">{content}</h3>;
    case 4:
      return <h4 id={id} className="scroll-m-20 text-xl font-semibold tracking-tight">{content}</h4>;
    case 5:
      return <h5 id={id} className="scroll-m-20 text-lg font-semibold tracking-tight">{content}</h5>;
    case 6:
      return <h6 id={id} className="scroll-m-20 text-base font-semibold tracking-tight">{content}</h6>;
    default:
      return <h3 id={id} className="scroll-m-20 text-2xl font-semibold tracking-tight">{content}</h3>;
  }
};

const ParagraphRenderer = ({ block }: { block: ParagraphBlock }) => {
  const { content, id } = block;
  return <p id={id} className="leading-7 [&:not(:first-child)]:mt-6">{content}</p>;
};

const ImageRenderer = ({ block }: { block: ImageBlock }) => {
  const { url, alt, caption, width, height, className, id } = block;
  return (
    <figure id={id} className={cn("my-6", className)}>
      <img 
        src={url} 
        alt={alt} 
        width={width} 
        height={height} 
        className="rounded-lg object-cover mx-auto"
      />
      {caption && (
        <figcaption className="text-sm text-center text-muted-foreground mt-2">{caption}</figcaption>
      )}
    </figure>
  );
};

const ButtonRenderer = ({ block }: { block: ButtonBlock }) => {
  const { label, url, openInNewTab, variant = 'default', size = 'default', className, id } = block;
  return (
    <div id={id} className="my-4">
      <Button 
        variant={variant}
        size={size}
        className={className}
        onClick={() => {
          if (openInNewTab) {
            window.open(url, '_blank');
          } else {
            window.location.href = url;
          }
        }}
      >
        {label}
      </Button>
    </div>
  );
};

const DividerRenderer = ({ block }: { block: DividerBlock }) => {
  const { className, id } = block;
  return <Separator id={id} className={cn("my-6", className)} />;
};

const ListRenderer = ({ block }: { block: ListBlock }) => {
  const { items, listType, className, id } = block;
  
  if (listType === 'ordered') {
    return (
      <ol id={id} className={cn("my-6 ml-6 list-decimal [&>li]:mt-2", className)}>
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ol>
    );
  }
  
  return (
    <ul id={id} className={cn("my-6 ml-6 list-disc [&>li]:mt-2", className)}>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
};

const ColumnRenderer = ({ block }: { block: ColumnBlock }) => {
  const { columns, gap = 'md', className, id } = block;
  
  const gapClasses = {
    none: 'gap-0',
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6',
  };
  
  return (
    <div 
      id={id} 
      className={cn(
        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 my-6", 
        gapClasses[gap],
        className
      )}
    >
      {columns.map((column, columnIndex) => (
        <div key={columnIndex} className="flex flex-col">
          {column.map((nestedBlock, blockIndex) => (
            <BlockRenderer key={blockIndex} block={nestedBlock} />
          ))}
        </div>
      ))}
    </div>
  );
};

const CodeRenderer = ({ block }: { block: CodeBlock }) => {
  const { code, language, showLineNumbers, className, id } = block;
  
  return (
    <pre 
      id={id} 
      className={cn(
        "my-6 overflow-x-auto rounded-lg border bg-muted p-4",
        showLineNumbers && "line-numbers",
        className
      )}
    >
      <code className={language && `language-${language}`}>
        {code}
      </code>
    </pre>
  );
};

const QuoteRenderer = ({ block }: { block: QuoteBlock }) => {
  const { quote, citation, className, id } = block;
  
  return (
    <figure id={id} className={cn("my-6", className)}>
      <blockquote className="border-l-4 border-primary pl-4 italic">
        {quote}
      </blockquote>
      {citation && (
        <figcaption className="text-sm text-muted-foreground mt-2">
          — {citation}
        </figcaption>
      )}
    </figure>
  );
};

const SpacerRenderer = ({ block }: { block: SpacerBlock }) => {
  const { height, id } = block;
  
  return <div id={id} style={{ height: `${height}px` }} />;
};

const HtmlRenderer = ({ block }: { block: HtmlBlock }) => {
  const { html, id } = block;
  
  return (
    <div 
      id={id} 
      className="my-6" 
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

const EmbedRenderer = ({ block }: { block: EmbedBlock }) => {
  const { embedCode, caption, aspectRatio = '16/9', className, id } = block;
  
  return (
    <figure id={id} className={cn("my-6", className)}>
      <div 
        className="relative w-full overflow-hidden"
        style={{ paddingBottom: `calc(${aspectRatio.replace('/', '*100/')}%)` }}
      >
        <div 
          className="absolute inset-0 w-full h-full"
          dangerouslySetInnerHTML={{ __html: embedCode }}
        />
      </div>
      {caption && (
        <figcaption className="text-sm text-center text-muted-foreground mt-2">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

export function BlockRenderer({ block, className }: BlockRendererProps) {
  switch (block.type) {
    case BlockType.HEADING:
      return <HeadingRenderer block={block} />;
    case BlockType.PARAGRAPH:
      return <ParagraphRenderer block={block} />;
    case BlockType.IMAGE:
      return <ImageRenderer block={block} />;
    case BlockType.BUTTON:
      return <ButtonRenderer block={block} />;
    case BlockType.DIVIDER:
      return <DividerRenderer block={block} />;
    case BlockType.LIST:
      return <ListRenderer block={block} />;
    case BlockType.COLUMNS:
      return <ColumnRenderer block={block} />;
    case BlockType.CODE:
      return <CodeRenderer block={block} />;
    case BlockType.QUOTE:
      return <QuoteRenderer block={block} />;
    case BlockType.SPACER:
      return <SpacerRenderer block={block} />;
    case BlockType.HTML:
      return <HtmlRenderer block={block} />;
    case BlockType.EMBED:
      return <EmbedRenderer block={block} />;
    default:
      return <div className="text-red-500">Unknown block type: {block.type}</div>;
  }
}

export default BlockRenderer;