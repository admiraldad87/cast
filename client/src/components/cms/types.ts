// Base Block Type
export type BlockType =
  | "heading"
  | "paragraph"
  | "image"
  | "divider"
  | "button"
  | "callout"
  | "list"
  | "quote"
  | "spacer"
  | "columns"
  | "embed"
  | "table"
  | "code"
  | "html";

// Base Block Interface
export interface BaseBlock {
  id: string;
  type: BlockType;
}

// Block Type Definitions
export interface HeadingBlock extends BaseBlock {
  type: "heading";
  content: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface ParagraphBlock extends BaseBlock {
  type: "paragraph";
  content: string;
}

export interface ImageBlock extends BaseBlock {
  type: "image";
  url: string;
  alt: string;
  caption?: string;
}

export interface DividerBlock extends BaseBlock {
  type: "divider";
}

export interface ButtonBlock extends BaseBlock {
  type: "button";
  text: string;
  url: string;
  variant: "primary" | "secondary" | "outline" | "ghost" | "link";
  size: "sm" | "default" | "lg" | "icon";
}

export interface CalloutBlock extends BaseBlock {
  type: "callout";
  content: string;
  variant: "default" | "info" | "warning" | "success" | "error";
}

export type ListItem = {
  id: string;
  content: string;
};

export interface ListBlock extends BaseBlock {
  type: "list";
  items: ListItem[];
  ordered: boolean;
}

export interface QuoteBlock extends BaseBlock {
  type: "quote";
  content: string;
  citation?: string;
}

export interface SpacerBlock extends BaseBlock {
  type: "spacer";
  height: number;
}

export type ColumnBlock = {
  id: string;
  content: Block[];
};

export interface ColumnsBlock extends BaseBlock {
  type: "columns";
  columns: ColumnBlock[];
  columnCount: 2 | 3 | 4;
}

export interface EmbedBlock extends BaseBlock {
  type: "embed";
  url: string;
  embedType: "youtube" | "vimeo" | "twitter" | "instagram" | "other";
  aspectRatio?: "16:9" | "4:3" | "1:1" | "auto";
}

export type TableRow = string[];

export interface TableBlock extends BaseBlock {
  type: "table";
  rows: number;
  cols: number;
  data: TableRow[];
  hasHeader: boolean;
}

export interface CodeBlock extends BaseBlock {
  type: "code";
  code: string;
  language: string;
}

export interface HtmlBlock extends BaseBlock {
  type: "html";
  html: string;
}

// Union type of all block types
export type Block =
  | HeadingBlock
  | ParagraphBlock
  | ImageBlock
  | DividerBlock
  | ButtonBlock
  | CalloutBlock
  | ListBlock
  | QuoteBlock
  | SpacerBlock
  | ColumnsBlock
  | EmbedBlock
  | TableBlock
  | CodeBlock
  | HtmlBlock;

// Component Props
export interface BlockEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
  readOnly?: boolean;
}

export interface BlockRendererProps {
  block: Block;
  index: number;
  readOnly?: boolean;
  onUpdate: (index: number, updatedBlock: Block) => void;
}

export interface BlockControlsProps {
  block: Block;
  index: number;
  onDelete: (index: number) => void;
  onDuplicate: (index: number) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onConfigure: (index: number) => void;
}

export interface BlockSelectorProps {
  onSelectBlock: (blockType: BlockType) => void;
  onClose: () => void;
}

// Page Data Type for CMS
export interface PageData {
  id?: number;
  title: string;
  slug: string;
  description?: string;
  content?: string;
  pageBlocks?: string | Block[];
  isActive: boolean;
  status: 'draft' | 'published' | 'archived';
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  expiresAt?: string;
  viewCount?: number;
  permissions?: {
    adminAccess: boolean;
    creatorAccess: boolean;
    userAccess: boolean;
    guestAccess: boolean;
  };
  metadata?: {
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    twitterTitle?: string;
    twitterDescription?: string;
    twitterImage?: string;
    canonicalUrl?: string;
    structuredData?: any;
  };
}