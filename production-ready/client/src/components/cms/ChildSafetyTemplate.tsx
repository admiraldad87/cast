
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";
import { Block } from './types';
import { useToast } from '@/hooks/use-toast';

const childSafetyTemplate: Block[] = [
  {
    "id": "heading-1",
    "type": "heading",
    "content": "Child Safety Standards",
    "level": 1
  },
  {
    "id": "paragraph-intro",
    "type": "paragraph",
    "content": "Last updated: May 4, 2025"
  },
  {
    "id": "paragraph-1",
    "type": "paragraph",
    "content": "OurCasts is committed to protecting children and preventing the exploitation of minors. This document outlines our standards and policies regarding child safety and our zero-tolerance approach to child sexual abuse and exploitation (CSAE)."
  },
  {
    "id": "heading-2",
    "type": "heading",
    "content": "Zero Tolerance Policy",
    "level": 2
  },
  {
    "id": "paragraph-2",
    "type": "paragraph",
    "content": "We maintain a strict zero-tolerance policy regarding any form of child exploitation or abuse. Any content or activity that exploits, sexualizes, or endangers minors is strictly prohibited and will result in immediate account termination and reporting to relevant authorities."
  },
  {
    "id": "heading-3",
    "type": "heading",
    "content": "Content Moderation",
    "level": 2
  },
  {
    "id": "list-1",
    "type": "list",
    "items": [
      {
        "id": "item-1-1",
        "content": "Active monitoring of all user-generated content"
      },
      {
        "id": "item-1-2",
        "content": "Automated detection systems for potentially harmful content"
      },
      {
        "id": "item-1-3",
        "content": "Manual review of flagged content by trained moderators"
      },
      {
        "id": "item-1-4",
        "content": "Immediate removal of any content that violates our standards"
      }
    ],
    "ordered": false
  },
  {
    "id": "heading-4",
    "type": "heading",
    "content": "Reporting Mechanisms",
    "level": 2
  },
  {
    "id": "paragraph-3",
    "type": "paragraph",
    "content": "We provide multiple channels for reporting concerns about child safety:"
  },
  {
    "id": "list-2",
    "type": "list",
    "items": [
      {
        "id": "item-2-1",
        "content": "In-app reporting buttons on all user-generated content"
      },
      {
        "id": "item-2-2",
        "content": "Direct email to safety@ourcasts.com"
      },
      {
        "id": "item-2-3",
        "content": "24/7 emergency reporting hotline: 1-800-SAFE-KID"
      }
    ],
    "ordered": false
  },
  {
    "id": "callout-1",
    "type": "callout",
    "content": "If you encounter any content that exploits or endangers minors, please report it immediately. Your report will be treated with the utmost urgency and confidentiality.",
    "variant": "warning"
  },
  {
    "id": "heading-5",
    "type": "heading",
    "content": "Cooperation with Law Enforcement",
    "level": 2
  },
  {
    "id": "paragraph-4",
    "type": "paragraph",
    "content": "We actively cooperate with law enforcement agencies and report all instances of CSAE to relevant authorities, including:"
  },
  {
    "id": "list-3",
    "type": "list",
    "items": [
      {
        "id": "item-3-1",
        "content": "National Center for Missing and Exploited Children (NCMEC)"
      },
      {
        "id": "item-3-2",
        "content": "Local law enforcement agencies"
      },
      {
        "id": "item-3-3",
        "content": "International law enforcement partners when applicable"
      }
    ],
    "ordered": false
  },
  {
    "id": "heading-6",
    "type": "heading",
    "content": "Prevention Measures",
    "level": 2
  },
  {
    "id": "list-4",
    "type": "list",
    "items": [
      {
        "id": "item-4-1",
        "content": "Age verification systems for all users"
      },
      {
        "id": "item-4-2",
        "content": "Restricted messaging features for minors"
      },
      {
        "id": "item-4-3",
        "content": "Regular safety audits and updates"
      },
      {
        "id": "item-4-4",
        "content": "Ongoing staff training on child safety"
      }
    ],
    "ordered": false
  },
  {
    "id": "heading-7",
    "type": "heading",
    "content": "Contact Information",
    "level": 2
  },
  {
    "id": "paragraph-5",
    "type": "paragraph",
    "content": "For any questions about our child safety standards or to report concerns:"
  },
  {
    "id": "list-5",
    "type": "list",
    "items": [
      {
        "id": "item-5-1",
        "content": "Email: safety@ourcasts.com"
      },
      {
        "id": "item-5-2",
        "content": "Emergency Hotline: 1-800-SAFE-KID"
      },
      {
        "id": "item-5-3",
        "content": "Postal Mail: OurCasts Safety Team, 123 Main Street, Anytown, USA 12345"
      }
    ],
    "ordered": false
  },
  {
    "id": "callout-2",
    "type": "callout",
    "content": "This child safety standards declaration demonstrates our commitment to protecting minors and preventing exploitation. It is regularly reviewed and updated to ensure maximum effectiveness.",
    "variant": "info"
  }
];

interface ChildSafetyTemplateProps {
  onImport: (blocks: Block[]) => void;
}

export function ChildSafetyTemplate({ onImport }: ChildSafetyTemplateProps) {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(false);

  const handleImportChildSafety = () => {
    const blocksWithNewIds = childSafetyTemplate.map(block => {
      if (block.type === 'list' && 'items' in block) {
        return {
          ...block,
          id: crypto.randomUUID(),
          items: block.items.map(item => ({
            ...item,
            id: crypto.randomUUID()
          }))
        };
      }
      return {
        ...block,
        id: crypto.randomUUID()
      };
    });
    
    onImport(blocksWithNewIds);
    setLoaded(true);
    
    toast({
      title: "Child Safety Standards Template Imported",
      description: "The child safety standards template has been successfully imported.",
    });
  };

  return (
    <Button 
      variant="outline" 
      size="sm" 
      onClick={handleImportChildSafety}
      disabled={loaded}
    >
      <FileText className="mr-2 h-4 w-4" />
      {loaded ? "Child Safety Standards Loaded" : "Load Child Safety Standards Template"}
    </Button>
  );
}
