import React from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function FAQPage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Frequently Asked Questions</h1>
          <p className="text-muted-foreground">Find answers to common questions about our creek monitoring platform.</p>
        </div>

        <Tabs defaultValue="general" className="mb-8">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="creeks">Creek Data</TabsTrigger>
            <TabsTrigger value="account">Your Account</TabsTrigger>
            <TabsTrigger value="community">Community</TabsTrigger>
          </TabsList>

          {/* General FAQs */}
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>General Questions</CardTitle>
                <CardDescription>Basic information about how to use the platform</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="what-is">
                    <AccordionTrigger>What is this platform?</AccordionTrigger>
                    <AccordionContent>
                      Our platform is a comprehensive creek monitoring system that provides real-time data on creek conditions. 
                      It combines USGS data with community features, allowing anglers and outdoor enthusiasts to track creek conditions, 
                      share experiences, and discover new fishing spots. The platform offers both technical data like water levels and 
                      flow rates as well as social features like comments and favorites.
                    </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="get-started">
                    <AccordionTrigger>How do I get started?</AccordionTrigger>
                    <AccordionContent>
                      <p>Getting started is easy:</p>
                      <ol className="list-decimal pl-5 mt-2 space-y-1">
                        <li>Create an account by clicking "Sign Up" in the top navigation bar</li>
                        <li>Browse creeks through the "Explore Creeks" section</li>
                        <li>Add creeks to your favorites for quick access</li>
                        <li>Visit creek detail pages to see comprehensive data and charts</li>
                        <li>Join the community by adding comments and following creators</li>
                      </ol>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="browsers">
                    <AccordionTrigger>Which browsers are supported?</AccordionTrigger>
                    <AccordionContent>
                      Our platform supports all modern browsers including Chrome, Firefox, Safari, and Edge. 
                      For the best experience, we recommend using the latest version of your preferred browser.
                      Mobile browsers are also supported for on-the-go access.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="cost">
                    <AccordionTrigger>Is there a cost to use the platform?</AccordionTrigger>
                    <AccordionContent>
                      Basic access to the platform is completely free. This includes viewing creek data, 
                      adding creeks to favorites, and participating in the community. We may offer premium features 
                      in the future, but our core functionality will always remain free to use.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Creek Data FAQs */}
          <TabsContent value="creeks">
            <Card>
              <CardHeader>
                <CardTitle>Creek Data Questions</CardTitle>
                <CardDescription>Information about creek data, measurements, and sources</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="data-source">
                    <AccordionTrigger>Where does the creek data come from?</AccordionTrigger>
                    <AccordionContent>
                      Our creek data comes directly from the United States Geological Survey (USGS) 
                      real-time water monitoring stations. We collect information on water levels (gage height), 
                      flow rates, and other parameters. The data is updated regularly and cached to ensure
                      optimal performance while maintaining accuracy.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="data-accuracy">
                    <AccordionTrigger>How accurate is the data?</AccordionTrigger>
                    <AccordionContent>
                      The data is highly accurate as it comes directly from USGS monitoring stations. 
                      However, there can be occasional delays in data transmission or temporary outages at 
                      specific stations. We always display the timestamp of when the data was last updated
                      so you know how current the information is.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="water-conditions">
                    <AccordionTrigger>What do the water condition indicators mean?</AccordionTrigger>
                    <AccordionContent>
                      <p>Our water condition indicators provide at-a-glance information about creek status:</p>
                      <ul className="list-disc pl-5 mt-2 space-y-1">
                        <li><span className="font-medium text-amber-500">Dry</span> - Very low water levels, potentially difficult for fishing</li>
                        <li><span className="font-medium text-blue-300">Low</span> - Below normal levels but still navigable</li>
                        <li><span className="font-medium text-blue-500">Normal</span> - Optimal water levels for most activities</li>
                        <li><span className="font-medium text-blue-700">High</span> - Above normal levels, use caution</li>
                        <li><span className="font-medium text-purple-600">Flood</span> - Significantly high water, potential flooding</li>
                        <li><span className="font-medium text-red-600">Dangerous</span> - Extremely high water, not safe for recreational use</li>
                      </ul>
                      <p className="mt-2">We also show trend indicators (rising, falling, stable) to indicate how conditions are changing.</p>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="refresh-data">
                    <AccordionTrigger>How often is the data refreshed?</AccordionTrigger>
                    <AccordionContent>
                      The platform automatically refreshes creek data approximately every 15 minutes. However, 
                      you can manually refresh data for any creek by clicking the "Refresh Data" button on the 
                      creek details page. This ensures you always have access to the most current information when needed.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Account FAQs */}
          <TabsContent value="account">
            <Card>
              <CardHeader>
                <CardTitle>Account Questions</CardTitle>
                <CardDescription>Managing your account, privacy, and personal data</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="create-account">
                    <AccordionTrigger>How do I create an account?</AccordionTrigger>
                    <AccordionContent>
                      Click the "Sign Up" button in the top navigation bar and follow the prompts. 
                      You'll need to provide a username, email address, and password. You can also 
                      sign up using your social media accounts like TikTok for a faster registration process.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="password-reset">
                    <AccordionTrigger>How do I reset my password?</AccordionTrigger>
                    <AccordionContent>
                      On the login page, click "Forgot Password" and enter the email address associated 
                      with your account. We'll send you an email with instructions to reset your password. 
                      For security reasons, password reset links expire after 24 hours.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="favorite-creeks">
                    <AccordionTrigger>How do I manage my favorite creeks?</AccordionTrigger>
                    <AccordionContent>
                      <p>You can manage your favorites in several ways:</p>
                      <ul className="list-disc pl-5 mt-2 space-y-1">
                        <li>To add a creek to favorites, click the heart icon on any creek card or detail page</li>
                        <li>View all your favorites by selecting "My Favorite Creeks" from the sidebar menu</li>
                        <li>Remove a creek from favorites by clicking the heart icon again</li>
                        <li>On the homepage, your favorite creeks appear in a dedicated section for quick access</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="account-privacy">
                    <AccordionTrigger>How is my account information protected?</AccordionTrigger>
                    <AccordionContent>
                      We take privacy seriously. Your password is encrypted and never stored in plain text. 
                      We only collect the information necessary to provide our services, and we never share
                      personal information with third parties without your consent. For more details, please 
                      refer to our Privacy Policy.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Community FAQs */}
          <TabsContent value="community">
            <Card>
              <CardHeader>
                <CardTitle>Community Features</CardTitle>
                <CardDescription>Information about social features, casts, comments, and more</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="comments">
                    <AccordionTrigger>How do creek comments work?</AccordionTrigger>
                    <AccordionContent>
                      Comments allow users to share insights about specific creeks. On any creek detail page, 
                      you'll find a comment section where you can read existing comments and add your own.
                      These comments are valuable for sharing real-time conditions, fishing tips, or warnings
                      about hazards that might not be reflected in the data.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="casts">
                    <AccordionTrigger>What are "Casts"?</AccordionTrigger>
                    <AccordionContent>
                      Casts are content posts made by creators on the platform. They typically include 
                      fishing reports, photos, videos, or stories about experiences at various creeks.
                      You can browse the latest casts on the homepage or view casts associated with 
                      specific creeks. If you've created a Creator profile, you can also publish your own casts.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="follow-creators">
                    <AccordionTrigger>How do I follow creators?</AccordionTrigger>
                    <AccordionContent>
                      To follow a creator, visit their profile page and click the "Follow" button. 
                      You'll then receive updates about their new content in your feed. You can manage
                      your followed creators in your account settings or view a list of suggested creators
                      to follow in the "Creators to Follow" section.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="become-creator">
                    <AccordionTrigger>How do I become a creator?</AccordionTrigger>
                    <AccordionContent>
                      To become a creator, go to your account settings and select "Create Creator Profile." 
                      You'll need to provide additional information about your channel or content focus.
                      Once approved, you'll be able to publish casts, grow your follower base, and
                      participate more deeply in the community.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="bg-muted p-6 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Still have questions?</h2>
          <p className="mb-4">
            If you couldn't find the answer you were looking for, feel free to reach out to our support team.
            We're here to help make your experience on our platform as smooth as possible.
          </p>
          <div className="flex space-x-4">
            <div className="bg-card p-4 rounded shadow-sm flex-1">
              <h3 className="font-medium mb-2">Email Support</h3>
              <p className="text-sm text-muted-foreground">Send us an email and we'll get back to you within 24 hours.</p>
              <p className="text-sm font-medium mt-2">support@creekmonitor.com</p>
            </div>
            <div className="bg-card p-4 rounded shadow-sm flex-1">
              <h3 className="font-medium mb-2">Community Help</h3>
              <p className="text-sm text-muted-foreground">Join our community forum to get help from other users and our team.</p>
              <p className="text-sm font-medium mt-2">forum.creekmonitor.com</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}