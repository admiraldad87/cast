import React from 'react';
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from '@/components/ui/accordion';
import { OnboardingTutorial } from "@/components/tutorial/onboarding-tutorial";
import { Button } from '@/components/ui/button';
import { Share2, DownloadCloud, Heart, Fish, HelpCircle, Droplets, MapPin, BarChart2 } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { useState } from 'react';

const FAQPage: React.FC = () => {
  const { isLoggedIn } = useUser();
  const [showTutorial, setShowTutorial] = useState(false);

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
          question: "Where does the creek data come from?",
          answer: "All creek data is sourced directly from the United States Geological Survey (USGS) real-time monitoring stations. These stations provide accurate, up-to-date information on water levels, flow rates, and other important metrics."
        },
        {
          question: "How often is creek data updated?",
          answer: "Creek data is typically updated every 15-60 minutes, depending on the USGS station. You can see the last update time on each creek's details page. You can also manually refresh the data by clicking the refresh button on any creek card."
        },
        {
          question: "What do the different colors mean on creek cards?",
          answer: "The color indicators show the current creek condition relative to its normal levels. Green indicates normal conditions, blue shows higher than normal water levels, yellow indicates slightly low levels, and red means significantly low water levels that may affect fishing conditions."
        },
        {
          question: "How can I understand the gage height and flow rate measurements?",
          answer: "Gage height (measured in feet) shows the water level at the monitoring station. Flow rate (measured in cubic feet per second or CFS) indicates how much water is passing through the creek. Higher numbers mean more water volume. The detailed creek page shows these measurements in context with historical averages."
        }
      ]
    },
    {
      id: "account-features",
      title: "Account & Features",
      icon: <Fish className="h-5 w-5 text-primary mr-2" />,
      questions: [
        {
          question: "What are favorite creeks?",
          answer: "Favorite creeks are monitoring locations you've saved for quick access. Click the heart icon on any creek to add it to your favorites. Your favorite creeks appear on your homepage for easy monitoring."
        },
        {
          question: "How do I comment on creeks?",
          answer: "When viewing a creek's details page, scroll down to find the comment section. You must be logged in to leave comments. Comments can include fishing reports, observations about conditions, or tips for other users."
        },
        {
          question: "What are 'Casts'?",
          answer: "Casts are user-created posts that can include photos, text, and creek locations. Think of them as fishing reports or updates that you want to share with the community. You can create casts from the 'Add Cast' button in the navigation."
        },
        {
          question: "What are Bass Coins?",
          answer: "Bass Coins are our platform's reward system. You earn them by participating in the community - completing tutorials, posting comments, creating casts, and other activities. They may be used for premium features in the future."
        }
      ]
    },
    {
      id: "fishing-conditions",
      title: "Understanding Fishing Conditions",
      icon: <BarChart2 className="h-5 w-5 text-primary mr-2" />,
      questions: [
        {
          question: "How can I tell if conditions are good for fishing?",
          answer: "Good fishing conditions vary by species and location, but generally stable water levels (green indicators) provide the best conditions. Rapidly rising water (dark blue) or extremely low water (red) often make fishing more challenging. Check the trend graph on creek detail pages to see how conditions have changed recently."
        },
        {
          question: "What is 'baseline' data?",
          answer: "Baseline data represents the historical normal values for a particular creek. We compare current readings against these baselines to show whether water levels and flow rates are higher, lower, or normal compared to typical conditions."
        },
        {
          question: "How do I read the USGS charts?",
          answer: "USGS charts show water levels and flow rates over time. The blue line shows the actual measurements, while the shaded area often represents historical norms. You can adjust the time period (7 days, 14 days, 30 days, or all data) to see different timeframes."
        },
        {
          question: "Do you provide weather data?",
          answer: "Yes, creek detail pages include current weather information for the creek's location, including temperature, precipitation forecast, and other relevant data that might affect fishing conditions."
        }
      ]
    },
    {
      id: "technical-help",
      title: "Technical Help",
      icon: <Share2 className="h-5 w-5 text-primary mr-2" />,
      questions: [
        {
          question: "The creek data isn't updating. What should I do?",
          answer: "First, try manually refreshing the data by clicking the refresh button on the creek card. If that doesn't work, the USGS station might be temporarily offline, or there could be a connection issue. Wait a few minutes and try again."
        },
        {
          question: "How do I report a bug or suggest a feature?",
          answer: "Please use the Feedback button in the footer or contact us at support@creekmonitor.com with details about what you experienced or what feature you'd like to see added."
        },
        {
          question: "Can I use the data from Creek Monitor on my website or app?",
          answer: "The data displayed on Creek Monitor comes from USGS, which is public domain. However, our specific visualization and analysis tools are proprietary. Please contact us if you're interested in API access or data partnerships."
        },
        {
          question: "How do I reset my password?",
          answer: "Click on 'Sign In' and then select 'Forgot Password' on the login page. Enter your email address, and we'll send you instructions to reset your password."
        }
      ]
    },
  ];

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
        </div>
      ))}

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