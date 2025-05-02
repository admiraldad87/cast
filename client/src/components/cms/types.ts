// Types for our CMS block editor

export enum BlockType {
  HEADING = 'heading',
  PARAGRAPH = 'paragraph',
  IMAGE = 'image',
  GALLERY = 'gallery',
  VIDEO = 'video',
  QUOTE = 'quote',
  CALL_TO_ACTION = 'callToAction',
  BUTTON = 'button',
  DIVIDER = 'divider',
  SPACER = 'spacer',
  COLUMNS = 'columns',
  LIST = 'list',
  TABLE = 'table',
  CODE = 'code',
  HTML = 'html',
  EMBED = 'embed',
  CREEK_CARD = 'creekCard',
  CREATOR_CARD = 'creatorCard',
  COLLECTION_CARD = 'collectionCard',
  FORM = 'form',
  ACCORDION = 'accordion',
  TABS = 'tabs',
}

export enum HeadingLevel {
  H1 = 'h1',
  H2 = 'h2',
  H3 = 'h3',
  H4 = 'h4',
  H5 = 'h5',
  H6 = 'h6',
}

export enum TextAlignment {
  LEFT = 'left',
  CENTER = 'center',
  RIGHT = 'right',
  JUSTIFY = 'justify',
}

export enum ListType {
  ORDERED = 'ordered',
  UNORDERED = 'unordered',
}

export enum EmbedType {
  YOUTUBE = 'youtube',
  VIMEO = 'vimeo',
  TWITTER = 'twitter',
  INSTAGRAM = 'instagram',
  TIKTOK = 'tiktok',
  CUSTOM = 'custom',
}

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
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
  alignment: TextAlignment;
}

export interface GalleryBlock extends BaseBlock {
  type: BlockType.GALLERY;
  images: {
    src: string;
    alt: string;
    caption?: string;
  }[];
  columns: number;
}

export interface VideoBlock extends BaseBlock {
  type: BlockType.VIDEO;
  src: string;
  caption?: string;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  controls: boolean;
  width?: number;
  height?: number;
}

export interface QuoteBlock extends BaseBlock {
  type: BlockType.QUOTE;
  content: string;
  citation?: string;
  alignment: TextAlignment;
}

export interface CallToActionBlock extends BaseBlock {
  type: BlockType.CALL_TO_ACTION;
  heading: string;
  content: string;
  buttonText: string;
  buttonUrl: string;
  backgroundColor?: string;
  textColor?: string;
  alignment: TextAlignment;
}

export interface ButtonBlock extends BaseBlock {
  type: BlockType.BUTTON;
  text: string;
  url: string;
  variant: 'primary' | 'secondary' | 'outline' | 'ghost' | 'link';
  size: 'sm' | 'md' | 'lg';
  alignment: TextAlignment;
}

export interface DividerBlock extends BaseBlock {
  type: BlockType.DIVIDER;
  style: 'solid' | 'dashed' | 'dotted';
  color?: string;
  thickness: number;
}

export interface SpacerBlock extends BaseBlock {
  type: BlockType.SPACER;
  height: number;
}

export interface ColumnsBlock extends BaseBlock {
  type: BlockType.COLUMNS;
  columns: {
    id: string;
    blocks: Block[];
    width: number;
  }[];
}

export interface ListBlock extends BaseBlock {
  type: BlockType.LIST;
  listType: ListType;
  items: string[];
}

export interface TableBlock extends BaseBlock {
  type: BlockType.TABLE;
  headers: string[];
  rows: string[][];
  caption?: string;
}

export interface CodeBlock extends BaseBlock {
  type: BlockType.CODE;
  content: string;
  language: string;
}

export interface HtmlBlock extends BaseBlock {
  type: BlockType.HTML;
  content: string;
}

export interface EmbedBlock extends BaseBlock {
  type: BlockType.EMBED;
  embedType: EmbedType;
  url: string;
  width?: number;
  height?: number;
  caption?: string;
}

export interface CreekCardBlock extends BaseBlock {
  type: BlockType.CREEK_CARD;
  creekId: number;
  showMetadata: boolean;
}

export interface CreatorCardBlock extends BaseBlock {
  type: BlockType.CREATOR_CARD;
  creatorId: number;
  showStats: boolean;
}

export interface CollectionCardBlock extends BaseBlock {
  type: BlockType.COLLECTION_CARD;
  collectionId: number;
  showCount: boolean;
}

export interface FormBlock extends BaseBlock {
  type: BlockType.FORM;
  fields: {
    id: string;
    label: string;
    type: 'text' | 'email' | 'number' | 'textarea' | 'select' | 'checkbox' | 'radio';
    placeholder?: string;
    required: boolean;
    options?: string[]; // For select/radio fields
  }[];
  submitButtonText: string;
  successMessage: string;
  submitAction: 'email' | 'webhook' | 'database';
  submitConfig: {
    email?: string;
    webhook?: string;
  };
}

export interface AccordionBlock extends BaseBlock {
  type: BlockType.ACCORDION;
  items: {
    id: string;
    title: string;
    content: string;
  }[];
  defaultOpen?: number;
}

export interface TabsBlock extends BaseBlock {
  type: BlockType.TABS;
  tabs: {
    id: string;
    title: string;
    content: string;
  }[];
  defaultTab?: number;
}

export type Block = 
  | HeadingBlock 
  | ParagraphBlock 
  | ImageBlock 
  | GalleryBlock 
  | VideoBlock 
  | QuoteBlock 
  | CallToActionBlock 
  | ButtonBlock 
  | DividerBlock 
  | SpacerBlock 
  | ColumnsBlock 
  | ListBlock 
  | TableBlock 
  | CodeBlock 
  | HtmlBlock 
  | EmbedBlock 
  | CreekCardBlock 
  | CreatorCardBlock 
  | CollectionCardBlock 
  | FormBlock
  | AccordionBlock
  | TabsBlock;