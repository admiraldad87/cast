import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Block, ListBlock, ListItem } from "./types";
import { FileText } from "lucide-react";

interface TermsOfServiceTemplateProps {
  onImport: (blocks: Block[]) => void;
}

export function TermsOfServiceTemplate({ onImport }: TermsOfServiceTemplateProps) {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(false);

  const handleImportTermsOfService = () => {
    try {
      // Generate new IDs for each block to ensure uniqueness
      const blocksWithNewIds = termsOfServiceTemplate.map(block => {
        // Generate a unique ID
        const newId = generateId();
        
        // Special handling for list blocks
        if (block.type === 'list') {
          const listBlock = block as ListBlock;
          return {
            ...block,
            id: newId,
            items: listBlock.items.map(item => ({
              ...item,
              id: generateId()
            }))
          };
        }
        
        return {
          ...block,
          id: newId
        };
      });
      
      onImport(blocksWithNewIds);
      setLoaded(true);
      
      toast({
        title: "Terms of Service Template Imported",
        description: "The Terms of Service template has been successfully imported.",
      });
    } catch (error) {
      console.error("Error importing Terms of Service template:", error);
      toast({
        title: "Import Failed",
        description: "There was an error importing the Terms of Service template.",
        variant: "destructive",
      });
    }
  };

  return (
    <Button 
      variant="outline" 
      size="sm" 
      onClick={handleImportTermsOfService}
      disabled={loaded}
    >
      <FileText className="mr-2 h-4 w-4" />
      {loaded ? "Terms of Service Loaded" : "Load Terms of Service Template"}
    </Button>
  );
}

function generateId() {
  return Math.random().toString(36).substring(2, 15);
}

// Terms of Service template data
const termsOfServiceTemplate: Block[] = [
  {
    "id": "heading-1",
    "type": "heading",
    "content": "Terms of Service",
    "level": 1
  },
  {
    "id": "paragraph-intro",
    "type": "paragraph",
    "content": "Welcome to OurCasts! These Terms of Service ('Terms') govern your use of the OurCasts website, mobile applications, and services (collectively, the 'Service'). Please read these Terms carefully before using our platform."
  },
  {
    "id": "heading-effective-date",
    "type": "heading",
    "content": "Effective Date",
    "level": 3
  },
  {
    "id": "paragraph-effective-date",
    "type": "paragraph",
    "content": "These Terms are effective as of May 7, 2025."
  },
  {
    "id": "heading-acceptance",
    "type": "heading",
    "content": "1. Acceptance of Terms",
    "level": 2
  },
  {
    "id": "paragraph-acceptance",
    "type": "paragraph",
    "content": "By accessing or using our Service, you agree to be bound by these Terms. If you disagree with any part of the Terms, you may not access the Service."
  },
  {
    "id": "heading-privacy",
    "type": "heading",
    "content": "2. Privacy and Location Data",
    "level": 2
  },
  {
    "id": "paragraph-privacy-intro",
    "type": "paragraph",
    "content": "At OurCasts, we prioritize your privacy, especially when it comes to location information. We understand that fishing spots are personal and often kept private, which is why we've built our platform with your privacy in mind."
  },
  {
    "id": "paragraph-location-consent",
    "type": "paragraph",
    "content": "Your location data is never stored or shared without your explicit consent. When you choose to share creek reports or cast information, you control exactly what location information is included. We believe that protecting your fishing sanctuaries is essential to preserving the joy and peace that fishing brings."
  },
  {
    "id": "callout-privacy",
    "type": "callout",
    "content": "Your fishing locations are your business. We will never track, store, or share your precise location without your explicit permission, and you can revoke this permission at any time.",
    "variant": "info"
  },
  {
    "id": "paragraph-location-privacy",
    "type": "paragraph",
    "content": "We understand that anglers value their fishing spots as treasured discoveries. OurCasts is designed to let you share your experiences while maintaining control over exactly how much location detail you reveal. From general area descriptions to exact coordinates, you decide what others can see."
  },
  {
    "id": "paragraph-privacy-policy",
    "type": "paragraph",
    "content": "For more details on how we collect, use, and protect your data, please refer to our Privacy Policy."
  },
  {
    "id": "heading-account",
    "type": "heading",
    "content": "3. Account Creation and Security",
    "level": 2
  },
  {
    "id": "paragraph-account-creation",
    "type": "paragraph",
    "content": "To use certain features of our Service, you may need to create an account. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account."
  },
  {
    "id": "paragraph-account-security",
    "type": "paragraph",
    "content": "We offer multiple authentication options, including email/password, Facebook, and other methods to ensure secure access to your account. You agree to notify us immediately of any unauthorized use of your account."
  },
  {
    "id": "heading-user-content",
    "type": "heading",
    "content": "4. User Content and Conduct",
    "level": 2
  },
  {
    "id": "paragraph-user-content",
    "type": "paragraph",
    "content": "Our platform allows you to share content such as casts, creek reports, comments, and other materials ('User Content'). You retain all rights to your User Content, but grant OurCasts a non-exclusive, royalty-free license to use, reproduce, and display such content for the purpose of providing and improving the Service."
  },
  {
    "id": "paragraph-conduct",
    "type": "paragraph",
    "content": "When using our Service, you agree not to:"
  },
  {
    "id": "list-prohibited",
    "type": "list",
    "items": [
      {
        "id": "item-1",
        "content": "Post content that violates others' privacy or intellectual property rights"
      },
      {
        "id": "item-2",
        "content": "Share false or misleading information about creek conditions"
      },
      {
        "id": "item-3",
        "content": "Harass or harm other users or their reputation"
      },
      {
        "id": "item-4",
        "content": "Use the Service to spam or for any illegal activities"
      },
      {
        "id": "item-5",
        "content": "Attempt to access private fishing spots or location data of other users without permission"
      },
      {
        "id": "item-6",
        "content": "Try to determine exact locations of fishing spots when users have chosen not to share precise locations"
      },
      {
        "id": "item-7",
        "content": "Share or publish another user's private fishing locations without explicit permission"
      },
      {
        "id": "item-8",
        "content": "Scrape or collect user data without explicit consent"
      }
    ],
    "ordered": false
  },
  {
    "id": "heading-bass-coins",
    "type": "heading",
    "content": "5. Bass Coins and Virtual Economy",
    "level": 2
  },
  {
    "id": "paragraph-bass-coins",
    "type": "paragraph",
    "content": "Our platform includes a virtual economy based on Bass Coins, which can be earned through various activities on the platform, including accurate creek reports, community contributions, and participation in challenges."
  },
  {
    "id": "paragraph-bass-coins-2",
    "type": "paragraph",
    "content": "Bass Coins have no monetary value and cannot be exchanged for real currency. They exist solely within the OurCasts ecosystem and are subject to our management and discretion. We reserve the right to modify the Bass Coins system at any time."
  },
  {
    "id": "heading-creek-data",
    "type": "heading",
    "content": "6. Creek Information and Reporting",
    "level": 2
  },
  {
    "id": "paragraph-creek-data",
    "type": "paragraph",
    "content": "While we strive to provide accurate creek information through USGS data integration and user reports, we cannot guarantee the accuracy of all information on our platform. Creek conditions can change rapidly due to weather and other environmental factors."
  },
  {
    "id": "callout-creek-safety",
    "type": "callout",
    "content": "Always exercise caution and good judgment when visiting water bodies. Never rely solely on our platform's information for safety-critical decisions.",
    "variant": "warning"
  },
  {
    "id": "paragraph-community-reports",
    "type": "paragraph",
    "content": "We encourage community creek reporting to enhance the collective knowledge of our fishing community. However, when submitting reports, respect private property and access restrictions, and never trespass to obtain information."
  },
  {
    "id": "heading-modifications",
    "type": "heading",
    "content": "7. Modifications to Service and Terms",
    "level": 2
  },
  {
    "id": "paragraph-modifications",
    "type": "paragraph",
    "content": "We may modify or discontinue the Service at any time, with or without notice. We also reserve the right to update these Terms at any time. Continued use of the Service after any changes indicates your acceptance of the modified Terms."
  },
  {
    "id": "paragraph-notification",
    "type": "paragraph",
    "content": "We will make reasonable efforts to notify you of significant changes to these Terms through notifications on the platform or via email."
  },
  {
    "id": "heading-termination",
    "type": "heading",
    "content": "8. Termination",
    "level": 2
  },
  {
    "id": "paragraph-termination",
    "type": "paragraph",
    "content": "We reserve the right to terminate or suspend your account and access to the Service immediately, without prior notice or liability, for any reason, including but not limited to a breach of these Terms."
  },
  {
    "id": "paragraph-account-deletion",
    "type": "paragraph",
    "content": "You may delete your user account at any time through the profile edit area. Upon deletion, we will remove your personal information from our active databases, though some information may remain in our backups or archives as required by law."
  },
  {
    "id": "heading-disclaimer",
    "type": "heading",
    "content": "9. Disclaimer of Warranties",
    "level": 2
  },
  {
    "id": "paragraph-disclaimer",
    "type": "paragraph",
    "content": "The Service is provided on an 'as is' and 'as available' basis. OurCasts makes no warranties, expressed or implied, regarding the operation or availability of the Service, or the accuracy of creek information and conditions."
  },
  {
    "id": "paragraph-disclaimer-2",
    "type": "paragraph",
    "content": "We do not guarantee that the Service will meet your requirements or be available on an uninterrupted, secure, or error-free basis."
  },
  {
    "id": "heading-limitation",
    "type": "heading",
    "content": "10. Limitation of Liability",
    "level": 2
  },
  {
    "id": "paragraph-limitation",
    "type": "paragraph",
    "content": "In no event shall OurCasts, its directors, employees, partners, agents, suppliers, or affiliates be liable for any indirect, incidental, special, consequential, or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability to access or use the Service."
  },
  {
    "id": "heading-indemnification",
    "type": "heading",
    "content": "11. Indemnification",
    "level": 2
  },
  {
    "id": "paragraph-indemnification",
    "type": "paragraph",
    "content": "You agree to defend, indemnify, and hold harmless OurCasts and its licensors, service providers, and their respective officers, directors, employees, contractors, agents, licensors, suppliers, successors, and assigns from and against any claims, liabilities, damages, judgments, awards, losses, costs, expenses, or fees (including reasonable attorneys' fees) arising out of or relating to your violation of these Terms or your use of the Service."
  },
  {
    "id": "heading-governing-law",
    "type": "heading",
    "content": "12. Governing Law",
    "level": 2
  },
  {
    "id": "paragraph-governing-law",
    "type": "paragraph",
    "content": "These Terms shall be governed by and construed in accordance with the laws of the United States and the State of Ohio, without regard to its conflict of law provisions."
  },
  {
    "id": "heading-contact",
    "type": "heading",
    "content": "13. Contact Us",
    "level": 2
  },
  {
    "id": "paragraph-contact",
    "type": "paragraph",
    "content": "If you have any questions about these Terms, please contact us through our support channels or at support@ourcasts.com."
  },
  {
    "id": "paragraph-conclusion",
    "type": "paragraph",
    "content": "Thank you for using OurCasts - Where every cast tells a story."
  }
];