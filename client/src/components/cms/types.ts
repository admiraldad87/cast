// Block Types Enum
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

// Heading Levels
export enum HeadingLevel {
  H1 = 'h1',
  H2 = 'h2',
  H3 = 'h3',
  H4 = 'h4',
  H5 = 'h5',
  H6 = 'h6',
}

// Text Alignment
export enum TextAlignment {
  LEFT = 'left',
  CENTER = 'center',
  RIGHT = 'right',
  JUSTIFY = 'justify',
}

// List Types 
export enum ListType {
  ORDERED = 'ordered',
  UNORDERED = 'unordered',
}

// Block Interfaces
export interface BaseBlock {
  id: string;
  type: BlockType;
  order: number;
}

export interface HeadingBlock extends BaseBlock {
  type: BlockType.HEADING;
  content: string;
  level: HeadingLevel;
  alignment: TextAlignment;
}

export interface ParagraphBlock extends BaseBlock {
  type: BlockType.PARAGRAPH;
  content: string;
  alignment: TextAlignment;
}

export interface ImageBlock extends BaseBlock {
  type: BlockType.IMAGE;
  src: string;
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
  alignment: TextAlignment;
}

export interface ButtonBlock extends BaseBlock {
  type: BlockType.BUTTON;
  text: string;
  url: string;
  variant: 'primary' | 'secondary' | 'outline'; // Will be mapped to shadcn variants
  size: 'small' | 'medium' | 'large'; // Will be mapped to shadcn sizes
  alignment: TextAlignment;
  openInNewTab: boolean;
}

export interface DividerBlock extends BaseBlock {
  type: BlockType.DIVIDER;
  style: 'solid' | 'dashed' | 'dotted';
  width: number; // as percentage
  color?: string;
}

export interface ListBlock extends BaseBlock {
  type: BlockType.LIST;
  items: string[];
  listType: ListType;
}

export interface ColumnsBlock extends BaseBlock {
  type: BlockType.COLUMNS;
  columns: (HeadingBlock | ParagraphBlock | ImageBlock | ButtonBlock | ListBlock)[][];
  columnsCount: 2 | 3 | 4;
  columnGap: number;
}

export interface CodeBlock extends BaseBlock {
  type: BlockType.CODE;
  content: string;
  language: string;
}

export interface QuoteBlock extends BaseBlock {
  type: BlockType.QUOTE;
  content: string;
  citation?: string;
}

export interface SpacerBlock extends BaseBlock {
  type: BlockType.SPACER;
  height: number;
}

export interface HtmlBlock extends BaseBlock {
  type: BlockType.HTML;
  content: string;
}

export interface EmbedBlock extends BaseBlock {
  type: BlockType.EMBED;
  url: string;
  caption?: string;
  aspectRatio?: string;
}

export type ContentBlock = 
  | HeadingBlock
  | ParagraphBlock
  | ImageBlock
  | ButtonBlock
  | DividerBlock
  | ListBlock
  | ColumnsBlock
  | CodeBlock
  | QuoteBlock
  | SpacerBlock
  | HtmlBlock
  | EmbedBlock;

// Define page data interface
export interface PageData {
  id?: number;
  title: string;
  slug: string;
  description?: string;
  pageBlocks: ContentBlock[];
  isActive: boolean;
  hasCustomCode?: boolean;
  customCodePath?: string;
  permissions?: {
    id?: number;
    pageId?: number;
    adminAccess: boolean;
    creatorAccess: boolean;
    userAccess: boolean;
    guestAccess: boolean;
  };
}