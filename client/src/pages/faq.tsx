
import React, { useState, useCallback } from 'react';
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { OnboardingTutorial } from "@/components/tutorial/onboarding-tutorial";
import { Share2, DownloadCloud, Heart, Fish, HelpCircle, Droplets, MapPin, BarChart2, Search, ThumbsUp, ThumbsDown, Mail } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const FAQPage: React.FC = () => {
  const { isLoggedIn } = useUser();
  const { toast } = useToast();
  const [showTutorial, setShowTutorial] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [helpfulFeedback, setHelpfulFeedback] = useState<Record<string, boolean>>({});

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value.toLowerCase());
  }, []);

  const handleFeedback = useCallback((categoryId: string, isHelpful: boolean) => {
    setHelpfulFeedback(prev => ({ ...prev, [categoryId]: isHelpful }));
    toast({
      description: isHelpful ? "Thanks for your feedback!" : "Thanks for letting us know. We'll work on improving this section.",
      duration: 3000
    });
  }, [toast]);

  const faqCategories = [
    {
      id: "getting-started",
      title: "Getting Started",
      icon: <HelpCircle className="h-5 w-5 text-primary mr-2" />,
      questions: [
        {
          question: "What is Creek Monitor?",
          answer: "Creek Monitor is a platform that provides real-time information about creek conditions for fishing and outdoor enthusiasts. It pulls data directly from USGS monitoring stations and displays water levels, flow rates, and other critical information in an easy-to-understand format."
        },
        {
          question: "How do I create an account?",
          answer: "Click on the 'Sign Up' button in the top right corner of the homepage. You'll need to provide an email address and create a password. Once registered, you can customize your profile, save favorite creeks, and participate in the community."
        },
        {
          question: "Is there a mobile app available?",
          answer: "Currently, Creek Monitor is a web application optimized for both desktop and mobile browsers. You can add it to your home screen on mobile devices for quick access."
        },
        {
          question: "How do I navigate the site?",
          answer: "The main navigation menu provides access to all key sections: Home, Explore Creeks, Latest Casts (community posts), and your personal sections when logged in. The sidebar contains additional categories like Discovery, Personal, Community, and Resources."
        }
      ]
    },
    {
      id: "creek-data",
      title: "Creek Data & Monitoring",
      icon: <Droplets className="h-5 w-5 text-primary mr-2" />,
      questions: [
        {
          question: "How often is creek data updated?",
          answer: "Creek data is updated in real-time from USGS monitoring stations. Most stations update their readings every 15-30 minutes."
        },
        {
          question: "What do the depth and flow measurements mean?",
          answer: "Depth (measured in feet) indicates water level, while flow (measured in cubic feet per second or cfs) shows how fast water is moving. These measurements help determine fishing conditions."
        },
        {
          question: "How do I interpret creek conditions?",
          answer: "Generally, moderate flow rates and stable water levels are ideal for fishing. Extremely high flows might indicate dangerous conditions, while very low flows could mean difficult fishing conditions."
        },
        {
          question: "Can I get alerts for specific creeks?",
          answer: "Yes, by favoriting a creek and enabling notifications, you'll receive updates about significant changes in water conditions."
        }
      ]
    },
    {
      id: "account-features",
      title: "Account & Features",
      icon: <Fish className="h-5 w-5 text-primary mr-2" />,
      questions: [
        {
          question: "What are Bass Coins?",
          answer: "Bass Coins are our virtual currency that you can earn by participating in the community. Use them to unlock special features and support content creators."
        },
        {
          question: "How do I favorite a creek?",
          answer: "Click the heart icon on any creek card or creek detail page to add it to your favorites. Access your favorite creeks anytime from your profile."
        },
        {
          question: "What are Casts?",
          answer: "Casts are user-generated posts about fishing experiences, tips, or creek conditions. Share your own experiences or learn from others in the community."
        },
        {
          question: "How do Collections work?",
          answer: "Collections let you organize creeks, casts, and other content into themed groups. Create collections for your favorite fishing spots or specific types of fishing."
        }
      ]
    },
    {
      id: "fishing-conditions",
      title: "Understanding Fishing Conditions",
      icon: <BarChart2 className="h-5 w-5 text-primary mr-2" />,
      questions: [
        {
          question: "What's the best time to fish?",
          answer: "The best fishing times vary by season and species. Generally, early morning and evening hours are productive. Check creek conditions and weather forecasts for optimal timing."
        },
        {
          question: "How do weather conditions affect fishing?",
          answer: "Weather impacts water temperature, clarity, and fish behavior. Our platform shows current conditions and forecasts to help you plan your fishing trips."
        },
        {
          question: "What do the different creek ratings mean?",
          answer: "Creek ratings consider factors like water level, flow rate, and historical data to indicate fishing conditions from poor to excellent."
        }
      ]
    },
    {
      id: "technical-help",
      title: "Technical Help",
      icon: <HelpCircle className="h-5 w-5 text-primary mr-2" />,
      questions: [
        {
          question: "How do I reset my password?",
          answer: "Click 'Forgot Password' on the login page and follow the instructions sent to your email address."
        },
        {
          question: "Why isn't data showing for a specific creek?",
          answer: "This might occur if the USGS station is temporarily offline or undergoing maintenance. Try refreshing the page or check back later."
        },
        {
          question: "How do I report a problem?",
          answer: "Use the 'Contact Support' button at the bottom of this page or email our support team directly."
        },
        {
          question: "Can I use Creek Monitor offline?",
          answer: "While some basic features work offline, real-time creek data requires an internet connection."
        }
      ]
    }
  ];

  const filteredCategories = faqCategories.map(category => ({
    ...category,
    questions: category.questions.filter(q => 
      q.question.toLowerCase().includes(searchQuery) || 
      q.answer.toLowerCase().includes(searchQuery)
    )
  })).filter(category => category.questions.length > 0);

  return (
    <div className="w-full max-w-5xl mx-auto py-10 px-4 sm:px-6">
      <div className="flex flex-col gap-2 items-center text-center mb-8">
        <HelpCircle className="h-12 w-12 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">Frequently Asked Questions</h1>
        <p className="text-muted-foreground mt-2 mb-4">
          Find answers to common questions about using Creek Monitor
        </p>
        
        {isLoggedIn && (
          <Button 
            onClick={() => setShowTutorial(true)}
            className="mt-2"
          >
            Start Onboarding Tutorial
          </Button>
        )}

        {/* Search Input */}
        <div className="w-full max-w-md mt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search FAQs..."
              className="pl-10"
              onChange={handleSearch}
              value={searchQuery}
            />
          </div>
        </div>
      </div>

      {/* Categories grid for larger screens */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        {faqCategories.map((category) => (
          <a 
            key={category.id} 
            href={`#${category.id}`}
            className="flex items-center p-4 border rounded-lg hover:bg-muted/50 transition-colors"
          >
            {category.icon}
            <span className="font-medium">{category.title}</span>
          </a>
        ))}
      </div>

      {/* FAQ Accordion sections */}
      {filteredCategories.map((category) => (
        <div key={category.id} id={category.id} className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            {category.icon}
            <h2 className="text-2xl font-semibold">{category.title}</h2>
          </div>
          
          <Accordion type="single" collapsible className="w-full">
            {category.questions.map((faq, index) => (
              <AccordionItem key={index} value={`${category.id}-item-${index}`}>
                <AccordionTrigger className="text-left">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-muted-foreground">{faq.answer}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          {/* Feedback section */}
          <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t">
            <span className="text-sm text-muted-foreground">Was this section helpful?</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleFeedback(category.id, true)}
              className={cn(helpfulFeedback[category.id] === true && "bg-green-100")}
            >
              <ThumbsUp className="h-4 w-4 mr-1" />
              Yes
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleFeedback(category.id, false)}
              className={cn(helpfulFeedback[category.id] === false && "bg-red-100")}
            >
              <ThumbsDown className="h-4 w-4 mr-1" />
              No
            </Button>
          </div>
        </div>
      ))}

      {/* Contact Support Section */}
      <div className="mt-10 p-6 border rounded-lg bg-muted/20">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Still need help?
        </h3>
        <p className="text-muted-foreground mb-4">
          Can't find what you're looking for? Our support team is here to help.
        </p>
        <Button className="w-full sm:w-auto">
          Contact Support
        </Button>
      </div>

      {/* Back to top */}
      <div className="flex justify-center mt-10">
        <a href="#top" className="flex items-center gap-2 text-primary hover:underline">
          <Button variant="outline" size="sm">
            Back to top
          </Button>
        </a>
      </div>

      {/* Onboarding Tutorial */}
      <OnboardingTutorial 
        open={showTutorial} 
        onOpenChange={setShowTutorial} 
        autoStart={false}
        tutorialId={1}
      />
    </div>
  );
};

export default FAQPage;
