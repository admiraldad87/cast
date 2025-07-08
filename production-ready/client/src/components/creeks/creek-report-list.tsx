import { useState } from 'react';
import { useCreekReports, useReactToCreekReport, type CreekReport } from '@/hooks/use-creek-reports';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ThumbsUp, Award, AlertTriangle, Clock, Camera, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useUser } from '@/hooks/use-user';

interface CreekReportListProps {
  creekId: number;
}

const CreekReportList = ({ creekId }: CreekReportListProps) => {
  const { data: reports, isLoading, error } = useCreekReports(creekId);
  const reactToReport = useReactToCreekReport();
  const { toast } = useToast();
  const { user, isLoggedIn } = useUser();

  // Function to handle reaction to reports
  const handleReactToReport = (reportId: number, reactionType: 'like' | 'helpful' | 'accurate' | 'inaccurate') => {
    if (!isLoggedIn) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to react to reports',
        variant: 'default',
      });
      return;
    }

    reactToReport.mutate(
      { reportId, reactionType },
      {
        onSuccess: (response) => {
          if (response.reaction) {
            toast({
              title: 'Reaction added',
              description: `You marked this report as ${reactionType}`,
            });
          } else {
            toast({
              title: 'Reaction removed',
              description: `You removed your ${reactionType} reaction`,
            });
          }
        },
        onError: (error) => {
          toast({
            title: 'Error',
            description: error instanceof Error ? error.message : 'Failed to react to report',
            variant: 'destructive',
          });
        }
      }
    );
  };

  // Render loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="w-full h-32" />
        <Skeleton className="w-full h-32" />
        <Skeleton className="w-full h-32" />
      </div>
    );
  }

  // Render error state - only show error UI if we're sure it's not just empty data
  if (error && !(error instanceof Error && error.message === "Failed to fetch creek reports")) {
    return (
      <Card className="bg-destructive/10 border-destructive">
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2" />
            Error Loading Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>We couldn't load the creek reports. Please try again later.</p>
          <div className="mt-4 flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="flex items-center"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If no reports available
  if (!reports || reports.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-blue-50 to-green-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-center flex items-center justify-center gap-2">
            <Award className="h-5 w-5 text-yellow-500" />
            Earn Bass Coins by Adding Creek Reports!
          </CardTitle>
          <CardDescription className="text-center">
            Be the first to report conditions for this creek and earn rewards
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <div className="bg-white/80 p-4 rounded-lg border border-blue-100">
            <h4 className="font-semibold text-blue-800 mb-2">How Creek Reports Work:</h4>
            <div className="text-sm text-gray-700 space-y-1">
              <p>📸 Take a photo of current creek conditions</p>
              <p>📝 Report water level, clarity, flow rate, and debris</p>
              <p>🪙 Earn Bass Coins when your report is verified as accurate</p>
              <p>🎯 Help fellow anglers make better fishing decisions</p>
            </div>
          </div>
          
          <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
            <p className="text-sm font-medium text-yellow-800">
              💰 Accurate reports can earn you 25-50 Bass Coins!
            </p>
          </div>
          
          <div className="flex justify-center mt-4">
            <Button
              variant="default"
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center"
            >
              <Camera className="mr-2 h-4 w-4" />
              Submit Your First Report
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Render the reports
  return (
    <div className="space-y-6">
      {reports.map((report: CreekReport) => (
        <Card key={report.id} className="overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-3">
            {/* Report image */}
            <div className="md:col-span-1 h-48 md:h-full">
              <img 
                src={report.imageUrl} 
                alt="Creek Conditions" 
                className="w-full h-full object-cover"
              />
            </div>
            
            {/* Report details */}
            <div className="md:col-span-2">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">
                      Report by {report.username || 'Anonymous'}
                    </CardTitle>
                    <CardDescription>
                      {new Date(report.createdAt).toLocaleString()}
                    </CardDescription>
                  </div>
                  
                  <div className="flex items-center space-x-1">
                    {report.status === 'verified' ? (
                      <Badge className="bg-green-500">Verified</Badge>
                    ) : report.status === 'rejected' ? (
                      <Badge variant="destructive">Rejected</Badge>
                    ) : (
                      <Badge variant="outline" className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        Pending
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
                  <div className="bg-muted/30 p-2 rounded-md">
                    <div className="text-xs text-muted-foreground">Water Level</div>
                    <div className="font-medium capitalize">{report.waterLevel.replace(/_/g, ' ')}</div>
                  </div>
                  
                  <div className="bg-muted/30 p-2 rounded-md">
                    <div className="text-xs text-muted-foreground">Water Clarity</div>
                    <div className="font-medium capitalize">{report.waterClarity.replace(/_/g, ' ')}</div>
                  </div>
                  
                  <div className="bg-muted/30 p-2 rounded-md">
                    <div className="text-xs text-muted-foreground">Flow Rate</div>
                    <div className="font-medium capitalize">{report.flowRate.replace(/_/g, ' ')}</div>
                  </div>
                  
                  <div className="bg-muted/30 p-2 rounded-md">
                    <div className="text-xs text-muted-foreground">Debris Level</div>
                    <div className="font-medium capitalize">{report.debris.replace(/_/g, ' ')}</div>
                  </div>
                </div>
                
                {report.notes && (
                  <div className="mt-2">
                    <div className="text-sm text-muted-foreground mb-1">Notes:</div>
                    <p className="text-sm">{report.notes}</p>
                  </div>
                )}
              </CardContent>
              
              <CardFooter className="flex justify-between">
                <div className="flex space-x-2">
                  {(report.status === 'verified' || report.status === 'pending') && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center"
                        onClick={() => handleReactToReport(report.id, 'helpful')}
                        disabled={reactToReport.isPending}
                      >
                        <ThumbsUp className="h-4 w-4 mr-1" />
                        Helpful
                        {report.helpfulCount && report.helpfulCount > 0 ? (
                          <span className="ml-1 text-xs bg-secondary py-0.5 px-1.5 rounded-full">
                            {report.helpfulCount}
                          </span>
                        ) : null}
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center"
                        onClick={() => handleReactToReport(report.id, 'accurate')}
                        disabled={reactToReport.isPending}
                      >
                        <Award className="h-4 w-4 mr-1" />
                        Accurate
                      </Button>
                    </>
                  )}
                </div>
                
                {report.status === 'verified' && report.accuracyScore && (
                  <div>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-xs font-normal", 
                        report.accuracyScore >= 80 ? "border-green-500 text-green-600" : 
                        report.accuracyScore >= 60 ? "border-yellow-500 text-yellow-600" : 
                        "border-muted text-muted-foreground"
                      )}
                    >
                      Accuracy: {report.accuracyScore}%
                    </Badge>
                  </div>
                )}
              </CardFooter>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default CreekReportList;