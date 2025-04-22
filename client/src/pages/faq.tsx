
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
    // ... existing categories ...
  ];

  const filteredCategories = faqCategories.map(category => ({
    ...category,
    questions: category.questions.filter(q => 
      q.question.toLowerCase().includes(searchQuery) || 
      q.answer.toLowerCase().includes(searchQuery)
    )
  })).filter(category => category.questions.length > 0);

  return (
    <div className="container max-w-3xl py-10 px-4 sm:px-6">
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
