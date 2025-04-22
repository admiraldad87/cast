import React, { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { OnboardingTutorial } from "@/components/tutorial/onboarding-tutorial";
import { Search, ThumbsUp, ThumbsDown, Mail, HelpCircle } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const FAQPage: React.FC = () => {
  const { isLoggedIn } = useUser();
  const { toast } = useToast();
  const [showTutorial, setShowTutorial] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [helpfulFeedback, setHelpfulFeedback] = useState<Record<string, boolean>>({});

  // Fetch FAQs from the API
  const { data: faqs } = useQuery({
    queryKey: ['faqs'],
    queryFn: async () => {
      const response = await fetch('/api/faqs');
      if (!response.ok) {
        throw new Error('Failed to fetch FAQs');
      }
      return response.json();
    }
  });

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

  // Group FAQs by category
  const faqCategories = useMemo(() => {
    if (!faqs) return [];

    const groupedFaqs = faqs.reduce((acc, faq) => {
      if (!acc[faq.category]) {
        acc[faq.category] = [];
      }
      acc[faq.category].push(faq);
      return acc;
    }, {} as Record<string, typeof faqs>);

    return Object.entries(groupedFaqs)
      .map(([category, items]) => ({
        id: category.toLowerCase().replace(/\s+/g, '-'),
        title: category,
        icon: <HelpCircle className="h-5 w-5 text-primary mr-2" />,
        questions: items
          .filter(faq => 
            faq.question.toLowerCase().includes(searchQuery) || 
            faq.answer.toLowerCase().includes(searchQuery)
          )
          .sort((a, b) => a.order - b.order)
      }))
      .filter(category => category.questions.length > 0);
  }, [faqs, searchQuery]);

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

      {faqCategories.map((category) => (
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

      <div className="flex justify-center mt-10">
        <a href="#top" className="flex items-center gap-2 text-primary hover:underline">
          <Button variant="outline" size="sm">
            Back to top
          </Button>
        </a>
      </div>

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