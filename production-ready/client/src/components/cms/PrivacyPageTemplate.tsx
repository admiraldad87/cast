import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";
import { Block, ListBlock, ListItem } from './types';
import { useToast } from '@/hooks/use-toast';

const privacyPolicyTemplate: Block[] = [
  {
    "id": "heading-1",
    "type": "heading",
    "content": "Privacy Policy",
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
    "content": "OurCasts (\"we\", \"our\", or \"us\") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and share information about you when you use our website, mobile applications, and other online products and services (collectively, the \"Services\")."
  },
  {
    "id": "paragraph-2",
    "type": "paragraph",
    "content": "By using our Services, you agree to the collection, use, and sharing of your information as described in this Privacy Policy. If you do not agree with our policies and practices, do not use our Services."
  },
  {
    "id": "heading-2",
    "type": "heading",
    "content": "Information We Collect",
    "level": 2
  },
  {
    "id": "paragraph-3",
    "type": "paragraph",
    "content": "We collect several types of information from and about users of our Services, including:"
  },
  {
    "id": "list-1",
    "type": "list",
    "items": [
      {
        "id": "item-1-1",
        "content": "Information you provide to us directly, such as when you create an account, submit creek reports, or communicate with us."
      },
      {
        "id": "item-1-2",
        "content": "Information we collect automatically when you use the Services, such as your IP address, browser type, and usage data."
      },
      {
        "id": "item-1-3",
        "content": "Location information, which may include precise location data when you enable location services."
      },
      {
        "id": "item-1-4",
        "content": "Information from third parties, such as social media platforms or other services you connect to our platform."
      }
    ],
    "ordered": false
  },
  {
    "id": "heading-3",
    "type": "heading",
    "content": "Personal Information",
    "level": 3
  },
  {
    "id": "paragraph-4",
    "type": "paragraph",
    "content": "When you create an account, we collect information such as your name, email address, username, and password. You may also choose to provide additional information such as your profile picture, bio, and preferences."
  },
  {
    "id": "heading-4",
    "type": "heading",
    "content": "Creek Reports and Content",
    "level": 3
  },
  {
    "id": "paragraph-5",
    "type": "paragraph",
    "content": "When you submit creek reports or other content through our Services, we collect the information you provide, including photos, water conditions, descriptions, and comments. This information may be associated with your account and displayed publicly on our platform."
  },
  {
    "id": "callout-1",
    "type": "callout",
    "content": "Please be mindful when sharing sensitive information in public areas of the platform, as other users will be able to see it.",
    "variant": "info"
  },
  {
    "id": "heading-5",
    "type": "heading",
    "content": "Location Information",
    "level": 3
  },
  {
    "id": "paragraph-6",
    "type": "paragraph",
    "content": "We may collect and process information about your precise location with your consent. You can enable or disable location services when you use our Services through your device settings."
  },
  {
    "id": "heading-6",
    "type": "heading",
    "content": "How We Use Your Information",
    "level": 2
  },
  {
    "id": "paragraph-7",
    "type": "paragraph",
    "content": "We use the information we collect to:"
  },
  {
    "id": "list-2",
    "type": "list",
    "items": [
      {
        "id": "item-2-1",
        "content": "Provide, maintain, and improve our Services"
      },
      {
        "id": "item-2-2",
        "content": "Process and verify creek reports and other user content"
      },
      {
        "id": "item-2-3",
        "content": "Send notifications, updates, and support messages"
      },
      {
        "id": "item-2-4",
        "content": "Respond to your comments, questions, and requests"
      },
      {
        "id": "item-2-5",
        "content": "Conduct research and analytics to improve our Services"
      },
      {
        "id": "item-2-6",
        "content": "Protect the safety and security of our Services and users"
      },
      {
        "id": "item-2-7",
        "content": "Comply with legal obligations"
      }
    ],
    "ordered": false
  },
  {
    "id": "heading-7",
    "type": "heading",
    "content": "Sharing Your Information",
    "level": 2
  },
  {
    "id": "paragraph-8",
    "type": "paragraph",
    "content": "We may share your information in the following circumstances:"
  },
  {
    "id": "list-3",
    "type": "list",
    "items": [
      {
        "id": "item-3-1",
        "content": "With other users, when you post creek reports or other public content"
      },
      {
        "id": "item-3-2",
        "content": "With service providers who perform services on our behalf"
      },
      {
        "id": "item-3-3",
        "content": "As required by law or to protect our rights and the rights of others"
      },
      {
        "id": "item-3-4",
        "content": "In connection with a business transaction, such as a merger or acquisition"
      }
    ],
    "ordered": false
  },
  {
    "id": "heading-8",
    "type": "heading",
    "content": "Your Choices",
    "level": 2
  },
  {
    "id": "paragraph-9",
    "type": "paragraph",
    "content": "You have several choices regarding the information you provide to us:"
  },
  {
    "id": "heading-9",
    "type": "heading",
    "content": "Account Information",
    "level": 3
  },
  {
    "id": "paragraph-10",
    "type": "paragraph",
    "content": "You can update your account information at any time by accessing your account settings. You may also contact us to request deletion of your account, though we may retain certain information as required by law or for legitimate business purposes."
  },
  {
    "id": "heading-10",
    "type": "heading",
    "content": "Communications",
    "level": 3
  },
  {
    "id": "paragraph-11",
    "type": "paragraph",
    "content": "You can opt out of receiving promotional emails from us by following the instructions in those emails. Even if you opt out, we may still send you non-promotional emails, such as those about your account or our ongoing business relations."
  },
  {
    "id": "heading-11",
    "type": "heading",
    "content": "Mobile Push Notifications",
    "level": 3
  },
  {
    "id": "paragraph-12",
    "type": "paragraph",
    "content": "You can opt out of receiving push notifications through your device settings. Please note that opting out of receiving push notifications may impact your use of the Services."
  },
  {
    "id": "heading-12",
    "type": "heading",
    "content": "Cookies and Tracking Technologies",
    "level": 2
  },
  {
    "id": "paragraph-13",
    "type": "paragraph",
    "content": "We use cookies and similar tracking technologies to track the activity on our Services and hold certain information. Cookies are files with a small amount of data that may include an anonymous unique identifier."
  },
  {
    "id": "paragraph-14",
    "type": "paragraph",
    "content": "You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent. However, if you do not accept cookies, you may not be able to use some portions of our Services."
  },
  {
    "id": "heading-13",
    "type": "heading",
    "content": "Data Security",
    "level": 2
  },
  {
    "id": "paragraph-15",
    "type": "paragraph",
    "content": "We implement reasonable security measures to protect your personal information from unauthorized access, use, or disclosure. However, no method of transmission over the Internet or electronic storage is 100% secure, and we cannot guarantee absolute security."
  },
  {
    "id": "callout-2",
    "type": "callout",
    "content": "We encourage you to use strong passwords and to keep your login credentials confidential.",
    "variant": "warning"
  },
  {
    "id": "heading-14",
    "type": "heading",
    "content": "Children's Privacy",
    "level": 2
  },
  {
    "id": "paragraph-16",
    "type": "paragraph",
    "content": "Our Services are not intended for children under 13 years of age. We do not knowingly collect personal information from children under 13. If you are a parent or guardian and believe that your child has provided us with personal information, please contact us so that we can delete the information."
  },
  {
    "id": "heading-15",
    "type": "heading",
    "content": "Changes to Our Privacy Policy",
    "level": 2
  },
  {
    "id": "paragraph-17",
    "type": "paragraph",
    "content": "We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the \"Last updated\" date at the top of this page. You are advised to review this Privacy Policy periodically for any changes."
  },
  {
    "id": "heading-16",
    "type": "heading",
    "content": "Contact Us",
    "level": 2
  },
  {
    "id": "paragraph-18",
    "type": "paragraph",
    "content": "If you have any questions about this Privacy Policy, please contact us at:"
  },
  {
    "id": "list-4",
    "type": "list",
    "items": [
      {
        "id": "item-4-1",
        "content": "Email: privacy@ourcasts.com"
      },
      {
        "id": "item-4-2",
        "content": "Postal Mail: OurCasts Privacy Team, 123 Main Street, Anytown, USA 12345"
      }
    ],
    "ordered": false
  },
  {
    "id": "spacer-1",
    "type": "spacer",
    "height": 40
  },
  {
    "id": "callout-3",
    "type": "callout",
    "content": "This privacy policy is provided as a general template and should be reviewed by legal counsel before being used for your specific needs.",
    "variant": "info"
  }
];

interface PrivacyPageTemplateProps {
  onImport: (blocks: Block[]) => void;
}

export function PrivacyPageTemplate({ onImport }: PrivacyPageTemplateProps) {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(false);

  const handleImportPrivacyPolicy = () => {
    // Generate new IDs for each block to ensure uniqueness
    const blocksWithNewIds = privacyPolicyTemplate.map(block => {
      const newBlock = { ...block, id: generateId() };
      
      // Special handling for list blocks which have items
      if (block.type === 'list' && 'items' in block) {
        // Cast to specific block type for proper typing
        const listBlock = block as ListBlock;
        return {
          ...newBlock,
          items: listBlock.items.map((item: ListItem) => ({
            ...item,
            id: generateId()
          }))
        } as ListBlock;
      }
      
      return newBlock;
    });
    
    onImport(blocksWithNewIds);
    setLoaded(true);
    
    toast({
      title: "Privacy Policy Template Imported",
      description: "The privacy policy template has been successfully imported.",
    });
  };

  return (
    <Button 
      variant="outline" 
      size="sm" 
      onClick={handleImportPrivacyPolicy}
      disabled={loaded}
    >
      <FileText className="mr-2 h-4 w-4" />
      {loaded ? "Privacy Policy Loaded" : "Load Privacy Policy Template"}
    </Button>
  );
}

function generateId() {
  return Math.random().toString(36).substring(2, 15);
}