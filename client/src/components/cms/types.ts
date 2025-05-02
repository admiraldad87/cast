import { ButtonHTMLAttributes } from "react";

export enum BlockType {
  HEADING = 'heading',
  PARAGRAPH = 'paragraph',
  IMAGE = 'image',
  BUTTON = 'button',
  DIVIDER = 'divider',
  LIST = 'list',
  COLUMNS = 'columns',
  CODE = 'code',
  QUOTE = 'quote',
  SPACER = 'spacer',
  HTML = 'html',
  EMBED = 'embed',
}

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type ListType = 'ordered' | 'unordered';

export interface BaseBlock {
  id: string;
  type: BlockType;
}

export interface HeadingBlock extends BaseBlock {
  type: BlockType.HEADING;
  content: string;
  level: HeadingLevel;
}

export interface ParagraphBlock extends BaseBlock {
  type: BlockType.PARAGRAPH;
  content: string;
}

export interface ImageBlock extends BaseBlock {
  type: BlockType.IMAGE;
  url: string;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
  className?: string;
}

export type ButtonVariant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
export type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

export interface ButtonBlock extends BaseBlock {
  type: BlockType.BUTTON;
  label: string;
  url: string;
  openInNewTab?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export interface DividerBlock extends BaseBlock {
  type: BlockType.DIVIDER;
  className?: string;
}

export interface ListBlock extends BaseBlock {
  type: BlockType.LIST;
  items: string[];
  listType: ListType;
  className?: string;
}

export interface ColumnBlock extends BaseBlock {
  type: BlockType.COLUMNS;
  columns: ContentBlock[][];
  gap?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
}

export interface CodeBlock extends BaseBlock {
  type: BlockType.CODE;
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  className?: string;
}

export interface QuoteBlock extends BaseBlock {
  type: BlockType.QUOTE;
  quote: string;
  citation?: string;
  className?: string;
}

export interface SpacerBlock extends BaseBlock {
  type: BlockType.SPACER;
  height: number;
}

export interface HtmlBlock extends BaseBlock {
  type: BlockType.HTML;
  html: string;
}

export interface EmbedBlock extends BaseBlock {
  type: BlockType.EMBED;
  embedCode: string;
  caption?: string;
  aspectRatio?: string; // e.g., '16/9', '4/3'
  className?: string;
}

export type ContentBlock =
  | HeadingBlock
  | ParagraphBlock
  | ImageBlock
  | ButtonBlock
  | DividerBlock
  | ListBlock
  | ColumnBlock
  | CodeBlock
  | QuoteBlock
  | SpacerBlock
  | HtmlBlock
  | EmbedBlock;

export interface PagePermissions {
  adminAccess: boolean;
  creatorAccess: boolean;
  userAccess: boolean;
  guestAccess: boolean;
}

export interface PageData {
  id?: number;
  title: string;
  slug: string;
  description?: string;
  blocks: ContentBlock[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  permissions?: PagePermissions;
  metadata?: {
    seo?: {
      title?: string;
      description?: string;
      ogImage?: string;
      keywords?: string;
    };
    publishDate?: string;
    expiryDate?: string;
  };
}