import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { queryClient } from '@/lib/queryClient';

import AdminLayout from '@/components/admin/layout';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { 
  Select, 
  SelectContent, 
  SelectGroup, 
  SelectItem, 
  SelectLabel, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, Mail, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';

// Email validation schema
const formSchema = z.object({
  subject: z.string().min(1, 'Subject is required'),
  recipients: z.enum(['all', 'verified', 'unverified', 'creators', 'admins']),
  customRecipients: z.string().optional(),
  messageType: z.enum(['html', 'text']),
  message: z.string().min(1, 'Message is required'),
  testMode: z.boolean().default(false),
});

type FormData = z.infer<typeof formSchema>;

export default function AdminEmailPage() {
  const { toast } = useToast();
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [sentEmailResults, setSentEmailResults] = useState<any>(null);

  // Get all users for email sending
  const { data, isLoading: isLoadingUsers } = useQuery<{
    users: Array<{
      id: number;
      email: string;
      username: string;
      isAdmin?: boolean;
      isCreator?: boolean;
      emailVerified?: boolean;
    }>
  }>({
    queryKey: ['/api/admin/users'],
    enabled: true,
  });
  
  // Extract users array from the response or use empty array as fallback
  const users = data?.users || [];

  // Create a form instance with validation
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      subject: '',
      recipients: 'all',
      customRecipients: '',
      messageType: 'html',
      message: '',
      testMode: true,
    },
  });

  // Message templates for quick selection
  const messageTemplates = [
    {
      name: 'Welcome Message',
      subject: 'Welcome to OurCasts.com - Your Fishing Community',
      message: `<h2>Welcome to OurCasts.com!</h2>
<p>Hello {username},</p>
<p>We're excited to have you join our fishing community. Here are some things you can do:</p>
<ul>
  <li>Explore cast videos from our creators</li>
  <li>Create your own collections</li>
  <li>Follow your favorite fishing spots</li>
  <li>Connect with other fishing enthusiasts</li>
</ul>
<p>If you have any questions, feel free to reach out to our support team.</p>
<p>Tight lines!<br>The OurCasts.com Team</p>`,
    },
    {
      name: 'New Feature Announcement',
      subject: 'New Features Launched on OurCasts.com',
      message: `<h2>New Features Just Launched!</h2>
<p>Hello {username},</p>
<p>We've been working hard to improve your experience, and we're excited to announce our latest features:</p>
<ul>
  <li><strong>Enhanced Creek Tracking:</strong> Track water levels and conditions at your favorite fishing spots</li>
  <li><strong>Creator Awards:</strong> Give awards to your favorite fishing content</li>
  <li><strong>Improved Mobile Experience:</strong> Better navigation on all your devices</li>
</ul>
<p>Log in today to check out these exciting new features!</p>
<p>Happy fishing!<br>The OurCasts.com Team</p>`,
    },
    {
      name: 'Special Event',
      subject: 'Join Our Upcoming Fishing Event',
      message: `<h2>Special Event Invitation</h2>
<p>Hello {username},</p>
<p>We're hosting a special online event next weekend, and we'd love to have you join us!</p>
<p><strong>What:</strong> Live Q&A with professional anglers<br>
<strong>When:</strong> Saturday, May 15th at 2:00 PM EST<br>
<strong>Where:</strong> Live on the OurCasts.com platform</p>
<p>Don't miss this opportunity to learn from the pros and improve your fishing skills!</p>
<p>See you there!<br>The OurCasts.com Team</p>`,
    },
  ];

  // Apply a template to the form
  const applyTemplate = (template: any) => {
    form.setValue('subject', template.subject);
    form.setValue('message', template.message);
    form.setValue('messageType', 'html');
    // Generate preview
    generatePreview(template.message);
  };

  // Generate a preview of the email with the site theme
  const generatePreview = (message: string) => {
    // Use same style as the server-side email template
    const primaryColor = '#3b82f6'; // Blue color
    const bgColor = '#f8fafc';
    const textColor = '#334155';
    const footerColor = '#94a3b8';
    
    const previewHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Preview</title>
        <style>
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: ${textColor}; 
            background-color: ${bgColor}; 
            margin: 0; 
            padding: 0; 
          }
          .container { max-width: 600px; margin: 0 auto; background-color: white; }
          .header { background-color: ${primaryColor}; padding: 20px; text-align: center; }
          .header img { max-width: 200px; height: auto; }
          .content { padding: 30px 20px; }
          .button { 
            display: inline-block; 
            background-color: ${primaryColor}; 
            color: white; 
            text-decoration: none; 
            padding: 10px 20px; 
            border-radius: 4px; 
            margin: 15px 0; 
          }
          .footer { 
            text-align: center; 
            padding: 20px; 
            font-size: 12px; 
            color: ${footerColor}; 
            border-top: 1px solid #eaeaea; 
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <img src="${window.location.origin}/assets/logo-large.png" alt="OurCasts.com" />
          </div>
          <div class="content">
            ${message}
          </div>
          <div class="footer">
            &copy; ${new Date().getFullYear()} OurCasts.com - All Rights Reserved<br>
            This email was sent to you because you have an account with OurCasts.com.
          </div>
        </div>
      </body>
      </html>
    `;
    setPreviewHtml(previewHtml);
    setShowPreview(true);
  };

  // Count recipients based on selection
  const countRecipients = (recipientType: string) => {
    if (!users) return 0;
    
    // Ensure users is an array
    const userArray = Array.isArray(users) ? users : [];
    
    // Log what we're working with (for debugging)
    console.log(`Users count: ${userArray.length}, Type: ${recipientType}`);
    
    switch (recipientType) {
      case 'all':
        return userArray.length;
      case 'verified':
        return userArray.filter((user: any) => user.emailVerified).length;
      case 'unverified':
        return userArray.filter((user: any) => !user.emailVerified).length;
      case 'creators':
        // Check if a user is a creator (has creator account)
        return userArray.filter((user: any) => {
          return user.isCreator === true || (user.roles && user.roles.includes('creator'));
        }).length;
      case 'admins':
        return userArray.filter((user: any) => user.isAdmin).length;
      default:
        return 0;
    }
  };

  // Mutation for sending emails
  const sendEmailMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await fetch('/api/admin/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to send emails');
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      setSentEmailResults(data);
      toast({
        title: 'Emails Sent',
        description: `Successfully sent ${data.sentCount} emails.`,
        variant: 'default',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send emails',
        variant: 'destructive',
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: FormData) => {
    // Show preview before sending
    if (!showPreview) {
      generatePreview(data.message);
      return;
    }
    
    // Send emails
    sendEmailMutation.mutate(data);
  };

  return (
    <AdminLayout>
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Email Management</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Send Mass Email</CardTitle>
                <CardDescription>
                  Compose and send emails to multiple users at once.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="subject"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Subject</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter email subject..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="recipients"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel>Recipients</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-col space-y-1"
                            >
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="all" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  All Users 
                                  <Badge variant="outline" className="ml-2">
                                    {isLoadingUsers ? '...' : countRecipients('all')}
                                  </Badge>
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="verified" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  Verified Users
                                  <Badge variant="outline" className="ml-2">
                                    {isLoadingUsers ? '...' : countRecipients('verified')}
                                  </Badge>
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="unverified" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  Unverified Users
                                  <Badge variant="outline" className="ml-2">
                                    {isLoadingUsers ? '...' : countRecipients('unverified')}
                                  </Badge>
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="creators" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  Creators
                                  <Badge variant="outline" className="ml-2">
                                    {isLoadingUsers ? '...' : countRecipients('creators')}
                                  </Badge>
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="admins" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  Admins
                                  <Badge variant="outline" className="ml-2">
                                    {isLoadingUsers ? '...' : countRecipients('admins')}
                                  </Badge>
                                </FormLabel>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="messageType"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel>Message Type</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-row space-x-4"
                            >
                              <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="html" />
                                </FormControl>
                                <FormLabel className="font-normal">HTML</FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="text" />
                                </FormControl>
                                <FormLabel className="font-normal">Plain Text</FormLabel>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Message Content</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Enter email content..." 
                              {...field} 
                              rows={10}
                              className="font-mono"
                            />
                          </FormControl>
                          <FormDescription>
                            You can use HTML tags if you selected HTML message type.
                            Use {'{username}'} as a placeholder to include the recipient's username.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="testMode"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              Test Mode
                            </FormLabel>
                            <FormDescription>
                              When enabled, emails will only be sent to the admin email address.
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end space-x-2">
                      <Button 
                        type="button" 
                        variant="outline"
                        onClick={() => {
                          setShowPreview(false);
                          form.reset();
                        }}
                      >
                        Reset
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={sendEmailMutation.isPending}
                      >
                        {sendEmailMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending...
                          </>
                        ) : showPreview ? (
                          <>
                            <Mail className="mr-2 h-4 w-4" />
                            Send Emails
                          </>
                        ) : (
                          <>
                            Preview Email
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* Email Templates */}
            <Card>
              <CardHeader>
                <CardTitle>Email Templates</CardTitle>
                <CardDescription>
                  Quick templates to get started
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {messageTemplates.map((template, index) => (
                    <div 
                      key={index} 
                      className="p-4 hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => applyTemplate(template)}
                    >
                      <h3 className="font-medium">{template.name}</h3>
                      <p className="text-sm text-muted-foreground truncate">
                        {template.subject}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Statistics */}
            {sentEmailResults && (
              <Card>
                <CardHeader>
                  <CardTitle>Email Results</CardTitle>
                  <CardDescription>
                    Statistics from last email campaign
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Sent:</span>
                      <span className="font-medium">{sentEmailResults.sentCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Failed:</span>
                      <span className="font-medium">{sentEmailResults.failedCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Success Rate:</span>
                      <span className="font-medium">
                        {sentEmailResults.sentCount + sentEmailResults.failedCount > 0
                          ? Math.round(
                              (sentEmailResults.sentCount /
                                (sentEmailResults.sentCount + sentEmailResults.failedCount)) *
                                100
                            )
                          : 0}
                        %
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Email Preview */}
            {showPreview && (
              <Card>
                <CardHeader>
                  <CardTitle>Email Preview</CardTitle>
                  <CardDescription>
                    How your email will appear to recipients
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="border rounded-md overflow-hidden">
                    <div className="bg-primary px-4 py-3 text-primary-foreground flex justify-between items-center">
                      <div className="text-xl font-semibold">
                        {form.getValues().subject || 'Email Subject'}
                      </div>
                      <div className="text-xs opacity-80">
                        To: {form.getValues().testMode ? 'Your Email (Test Mode)' : `${countRecipients(form.getValues().recipients)} Recipients`}
                      </div>
                    </div>
                    <ScrollArea className="h-[500px] w-full bg-slate-50" type="always">
                      <div className="p-4 mx-auto max-w-[600px] bg-white shadow-sm my-4 rounded-sm">
                        <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
                      </div>
                    </ScrollArea>
                  </div>
                  <Alert className="mt-4">
                    <Info className="h-4 w-4" />
                    <AlertTitle>Preview Mode</AlertTitle>
                    <AlertDescription>
                      This is how your email will look. The actual email will include a larger logo 
                      and styling based on the site theme.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}