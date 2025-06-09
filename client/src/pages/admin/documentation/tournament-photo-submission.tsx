import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Camera, 
  Smartphone, 
  MessageCircle, 
  Brain, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Fish,
  Ruler,
  MapPin
} from 'lucide-react';

export default function TournamentPhotoSubmissionDocs() {
  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Tournament Photo Submission System</h1>
        <p className="text-gray-600">Complete guide for tournament catch submission methods and AI verification</p>
      </div>

      {/* Submission Methods Overview */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Camera className="h-5 w-5 mr-2" />
            Submission Methods
          </CardTitle>
          <CardDescription>
            Tournament creators can choose from three different catch submission methods
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 border rounded-lg">
              <MessageCircle className="h-8 w-8 mx-auto mb-3 text-blue-600" />
              <h3 className="font-semibold mb-2">Facebook Messenger</h3>
              <p className="text-sm text-gray-600">
                Creator provides Facebook name. Participants use "Message Creator" button to submit photos directly.
              </p>
              <Badge variant="outline" className="mt-2">Manual Review</Badge>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <Smartphone className="h-8 w-8 mx-auto mb-3 text-green-600" />
              <h3 className="font-semibold mb-2">SMS Text</h3>
              <p className="text-sm text-gray-600">
                Creator provides phone number. Participants text photos directly to tournament organizer.
              </p>
              <Badge variant="outline" className="mt-2">Manual Review</Badge>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <Brain className="h-8 w-8 mx-auto mb-3 text-purple-600" />
              <h3 className="font-semibold mb-2">Website Submission</h3>
              <p className="text-sm text-gray-600">
                Built-in photo upload with AI verification for species, length, and photo authenticity.
              </p>
              <Badge variant="default" className="mt-2">AI Verified</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Verification System */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Brain className="h-5 w-5 mr-2" />
            AI Verification Features
          </CardTitle>
          <CardDescription>
            Automated photo analysis for tournament catch submissions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <Fish className="h-5 w-5 mt-1 text-blue-600" />
                <div>
                  <h4 className="font-medium">Species Identification</h4>
                  <p className="text-sm text-gray-600">
                    Automatically identifies fish species from photos with confidence scoring
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Ruler className="h-5 w-5 mt-1 text-green-600" />
                <div>
                  <h4 className="font-medium">Length Measurement</h4>
                  <p className="text-sm text-gray-600">
                    Reads measurements from catch boards and measuring devices in photos
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <CheckCircle2 className="h-5 w-5 mt-1 text-purple-600" />
                <div>
                  <h4 className="font-medium">Mouth Position Verification</h4>
                  <p className="text-sm text-gray-600">
                    Verifies proper catch position with closed mouth requirement
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 mt-1 text-orange-600" />
                <div>
                  <h4 className="font-medium">GPS Location (Optional)</h4>
                  <p className="text-sm text-gray-600">
                    Captures location metadata when available for catch verification
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-3">Confidence Scoring</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>High Confidence:</span>
                  <Badge variant="default">90-100%</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Medium Confidence:</span>
                  <Badge variant="secondary">70-89%</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Low Confidence:</span>
                  <Badge variant="outline">Below 70%</Badge>
                </div>
              </div>
              <Separator className="my-3" />
              <p className="text-xs text-gray-600">
                Low confidence submissions are flagged for manual review by tournament creators or admins.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Photo Requirements */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Camera className="h-5 w-5 mr-2" />
            Photo Requirements
          </CardTitle>
          <CardDescription>
            Guidelines for valid tournament catch submissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-green-600 mb-3 flex items-center">
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Required Elements
              </h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Clear photo of entire fish on measuring board</li>
                <li>• Visible measurement markings and numbers</li>
                <li>• Fish mouth must be completely closed</li>
                <li>• Good lighting and focus</li>
                <li>• Photo must include catch board with clear numbers</li>
                <li>• Fish must be positioned properly on measuring device</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-red-600 mb-3 flex items-center">
                <XCircle className="h-4 w-4 mr-2" />
                Invalid Submissions
              </h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Blurry or poorly lit photos</li>
                <li>• Fish mouth open or partially open</li>
                <li>• No measuring device visible</li>
                <li>• Edited or manipulated photos</li>
                <li>• Multiple fish in single photo</li>
                <li>• Measurement numbers not clearly visible</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verification Process */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Verification Workflow</CardTitle>
          <CardDescription>
            Step-by-step process for catch submission verification
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-blue-600">1</span>
              </div>
              <div>
                <h4 className="font-medium">Photo Submission</h4>
                <p className="text-sm text-gray-600">
                  Participant submits catch photo via chosen method (website, messenger, or SMS)
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-blue-600">2</span>
              </div>
              <div>
                <h4 className="font-medium">AI Analysis (Website Submissions)</h4>
                <p className="text-sm text-gray-600">
                  Automated verification of species, length, mouth position, and photo authenticity
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-blue-600">3</span>
              </div>
              <div>
                <h4 className="font-medium">Review Process</h4>
                <p className="text-sm text-gray-600">
                  Tournament creator reviews submissions. High-confidence AI results auto-approve.
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-blue-600">4</span>
              </div>
              <div>
                <h4 className="font-medium">Leaderboard Update</h4>
                <p className="text-sm text-gray-600">
                  Approved catches are added to tournament leaderboard with verified measurements
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Creator Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Tournament Creator Controls</CardTitle>
          <CardDescription>
            Configuration options for tournament organizers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-3">Submission Method Setup</h4>
              <div className="space-y-3 text-sm">
                <div className="p-3 border rounded">
                  <strong>Facebook Messenger:</strong> Provide your Facebook name/profile
                </div>
                <div className="p-3 border rounded">
                  <strong>SMS Text:</strong> Provide your phone number for direct texting
                </div>
                <div className="p-3 border rounded">
                  <strong>Website Upload:</strong> Enable AI verification and set confidence thresholds
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-3">Verification Settings</h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between p-3 border rounded">
                  <span>Auto-approve high confidence (90%+)</span>
                  <Badge variant="default">Recommended</Badge>
                </div>
                <div className="flex items-center justify-between p-3 border rounded">
                  <span>Manual review medium confidence</span>
                  <Badge variant="secondary">70-89%</Badge>
                </div>
                <div className="flex items-center justify-between p-3 border rounded">
                  <span>Flag low confidence for review</span>
                  <Badge variant="outline">&lt;70%</Badge>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}