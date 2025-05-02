import React from 'react';
import {
  BlockType,
  ContentBlock,
  HeadingBlock,
  ParagraphBlock,
  ImageBlock,
  ButtonBlock,
  DividerBlock,
  ListBlock,
  CodeBlock,
  QuoteBlock,
  SpacerBlock,
  HtmlBlock,
  EmbedBlock
} from './types';
import { Button } from '@/components/ui/button';

interface BlockRendererProps {
  block: ContentBlock;
  isEditing?: boolean;
}

export function BlockRenderer({ block, isEditing = false }: BlockRendererProps) {
  const getAlignmentClass = (alignment: string) => {
    switch (alignment) {
      case 'left':
        return 'text-left';
      case 'center':
        return 'text-center';
      case 'right':
        return 'text-right';
      case 'justify':
        return 'text-justify';
      default:
        return 'text-left';
    }
  };

  switch (block.type) {
    case BlockType.HEADING: {
      const headingBlock = block as HeadingBlock;
      const alignmentClass = getAlignmentClass(headingBlock.alignment);
      
      const HeadingTag = headingBlock.level as keyof JSX.IntrinsicElements;
      
      return (
        <HeadingTag className={`${alignmentClass} font-bold`}>
          {headingBlock.content}
        </HeadingTag>
      );
    }
    
    case BlockType.PARAGRAPH: {
      const paragraphBlock = block as ParagraphBlock;
      const alignmentClass = getAlignmentClass(paragraphBlock.alignment);
      
      return (
        <p className={`${alignmentClass} my-4`}>
          {paragraphBlock.content}
        </p>
      );
    }
    
    case BlockType.IMAGE: {
      const imageBlock = block as ImageBlock;
      const alignmentClass = getAlignmentClass(imageBlock.alignment);
      
      return (
        <div className={`${alignmentClass} my-4`}>
          <img 
            src={imageBlock.src} 
            alt={imageBlock.alt || ''} 
            className="max-w-full rounded-lg"
            style={{
              width: imageBlock.width ? `${imageBlock.width}px` : 'auto',
              height: imageBlock.height ? `${imageBlock.height}px` : 'auto',
            }}
          />
          {imageBlock.caption && (
            <p className="text-sm text-muted-foreground mt-2">{imageBlock.caption}</p>
          )}
        </div>
      );
    }
    
    case BlockType.BUTTON: {
      const buttonBlock = block as ButtonBlock;
      const alignmentClass = getAlignmentClass(buttonBlock.alignment);
      
      // Map custom button variants to shadcn variants
      const getButtonVariant = (variant: string) => {
        switch (variant) {
          case 'primary':
            return 'default';
          case 'secondary':
            return 'secondary';
          case 'outline':
            return 'outline';
          default:
            return 'default';
        }
      };
      
      // Map custom button sizes to shadcn sizes
      const getButtonSize = (size: string) => {
        switch (size) {
          case 'small':
            return 'sm';
          case 'medium':
            return 'default';
          case 'large':
            return 'lg';
          default:
            return 'default';
        }
      };
      
      return (
        <div className={`${alignmentClass} my-4`}>
          <Button
            variant={getButtonVariant(buttonBlock.variant)}
            size={getButtonSize(buttonBlock.size)}
            asChild
          >
            <a 
              href={buttonBlock.url}
              target={buttonBlock.openInNewTab ? '_blank' : '_self'}
              rel={buttonBlock.openInNewTab ? 'noopener noreferrer' : ''}
            >
              {buttonBlock.text}
            </a>
          </Button>
        </div>
      );
    }
    
    case BlockType.DIVIDER: {
      const dividerBlock = block as DividerBlock;
      
      return (
        <hr
          className="my-8"
          style={{
            width: `${dividerBlock.width}%`,
            margin: '2rem auto',
            borderStyle: dividerBlock.style,
            borderColor: dividerBlock.color || 'currentColor',
          }}
        />
      );
    }
    
    case BlockType.LIST: {
      const listBlock = block as ListBlock;
      
      if (listBlock.listType === 'ordered') {
        return (
          <ol className="my-4 pl-6 list-decimal">
            {listBlock.items.map((item, index) => (
              <li key={index} className="mb-2">{item}</li>
            ))}
          </ol>
        );
      }
      
      return (
        <ul className="my-4 pl-6 list-disc">
          {listBlock.items.map((item, index) => (
            <li key={index} className="mb-2">{item}</li>
          ))}
        </ul>
      );
    }
    
    case BlockType.CODE: {
      const codeBlock = block as CodeBlock;
      
      return (
        <div className="my-4 bg-muted p-4 rounded-lg">
          <pre className="overflow-x-auto text-sm">
            <code>{codeBlock.content}</code>
          </pre>
        </div>
      );
    }
    
    case BlockType.QUOTE: {
      const quoteBlock = block as QuoteBlock;
      
      return (
        <blockquote className="border-l-4 border-primary pl-4 my-6">
          <p className="italic">{quoteBlock.content}</p>
          {quoteBlock.citation && (
            <footer className="text-sm text-muted-foreground mt-2">
              — {quoteBlock.citation}
            </footer>
          )}
        </blockquote>
      );
    }
    
    case BlockType.SPACER: {
      const spacerBlock = block as SpacerBlock;
      
      return (
        <div 
          style={{ height: `${spacerBlock.height}px` }}
          className={isEditing ? "bg-muted/30 border border-dashed border-muted" : ""}
        />
      );
    }
    
    case BlockType.HTML: {
      const htmlBlock = block as HtmlBlock;
      
      return (
        <div 
          dangerouslySetInnerHTML={{ __html: htmlBlock.content }}
          className="my-4"
        />
      );
    }
    
    case BlockType.EMBED: {
      const embedBlock = block as EmbedBlock;
      
      return (
        <div className="my-4">
          <div className="relative overflow-hidden rounded-lg" style={{ paddingBottom: embedBlock.aspectRatio || '56.25%' }}>
            <iframe
              src={embedBlock.url}
              className="absolute top-0 left-0 w-full h-full border-0"
              allowFullScreen
              title="Embedded content"
            />
          </div>
          {embedBlock.caption && (
            <p className="text-sm text-muted-foreground mt-2">{embedBlock.caption}</p>
          )}
        </div>
      );
    }
    
    default:
      return <div>Unknown block type</div>;
  }
}

export default BlockRenderer;