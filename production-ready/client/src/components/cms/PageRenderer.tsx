import React from "react";
import { Block } from "./types";
import {
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AspectRatio } from "@/components/ui/aspect-ratio";

interface PageRendererProps {
  blocks: Block[];
  className?: string;
}

export function PageRenderer({ blocks, className }: PageRendererProps) {
  return (
    <div className={cn("cms-page-content", className)}>
      {blocks.map((block) => (
        <BlockRenderer key={block.id} block={block} />
      ))}
    </div>
  );
}

interface BlockRendererProps {
  block: Block;
}

function BlockRenderer({ block }: BlockRendererProps) {
  switch (block.type) {
    case "heading":
      return <HeadingRenderer block={block} />;
    case "paragraph":
      return <ParagraphRenderer block={block} />;
    case "image":
      return <ImageRenderer block={block} />;
    case "divider":
      return <DividerRenderer block={block} />;
    case "button":
      return <ButtonRenderer block={block} />;
    case "callout":
      return <CalloutRenderer block={block} />;
    case "list":
      return <ListRenderer block={block} />;
    case "quote":
      return <QuoteRenderer block={block} />;
    case "spacer":
      return <SpacerRenderer block={block} />;
    case "columns":
      return <ColumnsRenderer block={block} />;
    case "embed":
      return <EmbedRenderer block={block} />;
    case "table":
      return <TableRenderer block={block} />;
    case "code":
      return <CodeRenderer block={block} />;
    case "html":
      return <HtmlRenderer block={block} />;
    default:
      return null;
  }
}

function HeadingRenderer({ block }: { block: Block & { type: "heading" } }) {
  // Ensure block.level is one of the allowed values (1-6)
  const level = (typeof block.level === 'number' && block.level >= 1 && block.level <= 6) 
    ? block.level as (1 | 2 | 3 | 4 | 5 | 6)
    : 2;

  switch (level) {
    case 1:
      return (
        <h1 className="scroll-m-20 text-4xl font-bold tracking-tight mb-4">
          {block.content}
        </h1>
      );
    case 2:
      return (
        <h2 className="scroll-m-20 text-3xl font-semibold tracking-tight mb-3">
          {block.content}
        </h2>
      );
    case 3:
      return (
        <h3 className="scroll-m-20 text-2xl font-semibold tracking-tight mb-2">
          {block.content}
        </h3>
      );
    case 4:
      return (
        <h4 className="scroll-m-20 text-xl font-semibold tracking-tight mb-2">
          {block.content}
        </h4>
      );
    case 5:
      return (
        <h5 className="scroll-m-20 text-lg font-semibold tracking-tight mb-1">
          {block.content}
        </h5>
      );
    case 6:
      return (
        <h6 className="scroll-m-20 text-base font-semibold tracking-tight mb-1">
          {block.content}
        </h6>
      );
    default:
      return (
        <h2 className="scroll-m-20 text-3xl font-semibold tracking-tight mb-3">
          {block.content}
        </h2>
      );
  }
}

function ParagraphRenderer({ block }: { block: Block & { type: "paragraph" } }) {
  return <p className="leading-7 mb-4">{block.content}</p>;
}

function ImageRenderer({ block }: { block: Block & { type: "image" } }) {
  return (
    <div className="my-6">
      <img
        src={block.url}
        alt={block.alt || ""}
        className="rounded-md mx-auto max-w-full h-auto"
      />
      {block.caption && (
        <p className="text-sm text-center text-muted-foreground mt-2">
          {block.caption}
        </p>
      )}
    </div>
  );
}

function DividerRenderer({ block }: { block: Block & { type: "divider" } }) {
  return <Separator className="my-8" />;
}

function ButtonRenderer({ block }: { block: Block & { type: "button" } }) {
  // Map the variant to ensure compatibility with shadcn Button component
  const getButtonVariant = () => {
    switch (block.variant) {
      case "primary":
        return "default";
      case "secondary":
      case "outline":
      case "ghost":
      case "link":
        return block.variant;
      default:
        return "default";
    }
  };

  // Map the size to ensure compatibility with shadcn Button component
  const getButtonSize = () => {
    switch (block.size) {
      case "sm":
      case "lg":
        return block.size;
      case "md":
      default:
        return "default";
    }
  };

  return (
    <div className="my-6 flex justify-center">
      <Button
        variant={getButtonVariant()}
        size={getButtonSize()}
        className="justify-center"
        asChild
      >
        <a href={block.url} target="_blank" rel="noreferrer">
          {block.text}
        </a>
      </Button>
    </div>
  );
}

function CalloutRenderer({ block }: { block: Block & { type: "callout" } }) {
  const getCalloutStyles = () => {
    switch (block.variant) {
      case "info":
        return "bg-blue-50 border-blue-200 text-blue-800";
      case "warning":
        return "bg-amber-50 border-amber-200 text-amber-800";
      case "success":
        return "bg-green-50 border-green-200 text-green-800";
      case "error":
        return "bg-red-50 border-red-200 text-red-800";
      default:
        return "bg-gray-50 border-gray-200 text-gray-800";
    }
  };

  return (
    <Alert className={cn("my-6 border", getCalloutStyles())}>
      <AlertDescription>{block.content}</AlertDescription>
    </Alert>
  );
}

function ListRenderer({ block }: { block: Block & { type: "list" } }) {
  if (block.ordered) {
    return (
      <ol className="my-6 ml-6 list-decimal [&>li]:mt-2">
        {block.items.map((item) => (
          <li key={item.id}>{item.content}</li>
        ))}
      </ol>
    );
  }

  return (
    <ul className="my-6 ml-6 list-disc [&>li]:mt-2">
      {block.items.map((item) => (
        <li key={item.id}>{item.content}</li>
      ))}
    </ul>
  );
}

function QuoteRenderer({ block }: { block: Block & { type: "quote" } }) {
  return (
    <blockquote className="my-6 border-l-2 pl-6 italic">
      <p className="text-lg">{block.content}</p>
      {block.citation && (
        <footer className="text-sm text-muted-foreground mt-2">
          — {block.citation}
        </footer>
      )}
    </blockquote>
  );
}

function SpacerRenderer({ block }: { block: Block & { type: "spacer" } }) {
  return <div style={{ height: `${block.height}px` }} className="w-full"></div>;
}

function ColumnsRenderer({ block }: { block: Block & { type: "columns" } }) {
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
            <BlockRenderer key={nestedBlock.id} block={nestedBlock} />
          ))}
        </div>
      ))}
    </div>
  );
}

function EmbedRenderer({ block }: { block: Block & { type: "embed" } }) {
  const getAspectRatio = () => {
    switch (block.aspectRatio) {
      case "16:9":
        return 56.25; // (9 / 16) * 100
      case "4:3":
        return 75; // (3 / 4) * 100
      case "1:1":
        return 100;
      default:
        return 56.25; // default to 16:9
    }
  };

  const getEmbedContent = () => {
    if (block.embedType === "youtube") {
      // Extract YouTube ID
      const youtubeId = block.url.match(
        /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
      )?.[1];

      if (youtubeId) {
        return (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}`}
            title="YouTube video player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full absolute top-0 left-0 border-0"
          ></iframe>
        );
      }
    }

    if (block.embedType === "vimeo") {
      // Extract Vimeo ID
      const vimeoId = block.url.match(
        /(?:vimeo\.com\/)([0-9]+)/
      )?.[1];

      if (vimeoId) {
        return (
          <iframe
            src={`https://player.vimeo.com/video/${vimeoId}`}
            title="Vimeo video player"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="w-full h-full absolute top-0 left-0 border-0"
          ></iframe>
        );
      }
    }

    // Default fallback
    return (
      <div className="w-full h-full flex items-center justify-center bg-muted absolute top-0 left-0">
        <p className="text-muted-foreground">Embed not supported</p>
      </div>
    );
  };

  return (
    <div className="my-6">
      {block.aspectRatio === "auto" ? (
        <div className="embed-container">{getEmbedContent()}</div>
      ) : (
        <AspectRatio ratio={getAspectRatio()}>
          {getEmbedContent()}
        </AspectRatio>
      )}
    </div>
  );
}

function TableRenderer({ block }: { block: Block & { type: "table" } }) {
  return (
    <div className="my-6 w-full overflow-auto">
      <table className="w-full border-collapse border">
        {block.hasHeader && block.data.length > 0 && (
          <thead>
            <tr className="bg-muted">
              {block.data[0].map((cell, index) => (
                <th key={index} className="border px-4 py-2 text-left">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {block.data.slice(block.hasHeader ? 1 : 0).map((row, rowIndex) => (
            <tr key={rowIndex} className={rowIndex % 2 === 0 ? "bg-white" : "bg-muted/30"}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border px-4 py-2">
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

function CodeRenderer({ block }: { block: Block & { type: "code" } }) {
  return (
    <div className="my-6">
      <pre className="bg-muted p-4 rounded-md overflow-x-auto">
        <code>{block.code}</code>
      </pre>
    </div>
  );
}

function HtmlRenderer({ block }: { block: Block & { type: "html" } }) {
  return (
    <div
      className="my-6"
      dangerouslySetInnerHTML={{ __html: block.html }}
    ></div>
  );
}