export type BlockType = 
  | 'heading'
  | 'paragraph'
  | 'image'
  | 'list'
  | 'quote'
  | 'divider'
  | 'button'
  | 'callout'
  | 'columns'
  | 'spacer'
  | 'embed'
  | 'table'
  | 'code'
  | 'html';

export interface BaseBlock {
  id: string;
  type: BlockType;
  settings?: Record<string, any>;
}

export interface HeadingBlock extends BaseBlock {
  type: 'heading';
  content: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  align?: 'left' | 'center' | 'right';
}

export interface ParagraphBlock extends BaseBlock {
  type: 'paragraph';
  content: string;
  align?: 'left' | 'center' | 'right' | 'justify';
}

export interface ImageBlock extends BaseBlock {
  type: 'image';
  url: string;
  alt: string;
  caption?: string;
  align?: 'left' | 'center' | 'right' | 'wide' | 'full';
  link?: string;
}

export interface ListItem {
  id: string;
  content: string;
  checked?: boolean;
}

export interface ListBlock extends BaseBlock {
  type: 'list';
  items: ListItem[];
  listType: 'bullet' | 'ordered' | 'check';
}

export interface QuoteBlock extends BaseBlock {
  type: 'quote';
  content: string;
  citation?: string;
  align?: 'left' | 'center' | 'right';
}

export interface DividerBlock extends BaseBlock {
  type: 'divider';
  style?: 'solid' | 'dashed' | 'dotted';
  color?: string;
}

export interface ButtonBlock extends BaseBlock {
  type: 'button';
  text: string;
  url: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'link';
  size?: 'sm' | 'md' | 'lg';
  align?: 'left' | 'center' | 'right';
  openInNewTab?: boolean;
}

export interface CalloutBlock extends BaseBlock {
  type: 'callout';
  content: string;
  icon?: string;
  variant?: 'default' | 'info' | 'warning' | 'error' | 'success';
}

export interface ColumnBlock extends BaseBlock {
  content: Block[];
}

export interface ColumnsBlock extends BaseBlock {
  type: 'columns';
  columns: ColumnBlock[];
  columnGap?: 'none' | 'sm' | 'md' | 'lg';
  stackOn?: 'mobile' | 'tablet' | 'never';
}

export interface SpacerBlock extends BaseBlock {
  type: 'spacer';
  height: number;
}

export interface EmbedBlock extends BaseBlock {
  type: 'embed';
  url: string;
  embedType?: 'youtube' | 'vimeo' | 'twitter' | 'instagram' | 'tiktok' | 'general';
  aspectRatio?: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
  caption?: string;
}

export interface TableCell {
  id: string;
  content: string;
  header?: boolean;
}

export interface TableRow {
  id: string;
  cells: TableCell[];
}

export interface TableBlock extends BaseBlock {
  type: 'table';
  rows: TableRow[];
  hasHeaderRow?: boolean;
  hasHeaderColumn?: boolean;
}

export interface CodeBlock extends BaseBlock {
  type: 'code';
  code: string;
  language?: string;
  showLineNumbers?: boolean;
}

export interface HtmlBlock extends BaseBlock {
  type: 'html';
  html: string;
}

export type Block = 
  | HeadingBlock
  | ParagraphBlock
  | ImageBlock
  | ListBlock
  | QuoteBlock
  | DividerBlock
  | ButtonBlock
  | CalloutBlock
  | ColumnsBlock
  | SpacerBlock
  | EmbedBlock
  | TableBlock
  | CodeBlock
  | HtmlBlock;

export interface BlockEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
  readOnly?: boolean;
}

export type BlockSelectorProps = {
  onSelectBlock: (blockType: BlockType) => void;
  onClose: () => void;
};

export interface BlockControlsProps {
  block: Block;
  index: number;
  onDelete: (index: number) => void;
  onDuplicate: (index: number) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onConfigure: (index: number) => void;
}

export interface BlockRendererProps {
  block: Block;
  index: number;
  readOnly?: boolean;
  onUpdate?: (index: number, block: Block) => void;
}