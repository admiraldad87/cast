import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Play, Activity, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CronJob {
  name: string;
  isRunning: boolean;
  cronTime: string;
  nextRun: string;
  lastRun: string | null;
  timezone: string;
}

interface CronStatus {
  schedulerActive: boolean;
  totalJobs: number;
  activeJobs: number;
  nextJobName: string | null;
  nextJobTime: string | null;
}

export default function CronJobsPage() {
  const { toast } = useToast();

  const { data: cronJobs, isLoading: jobsLoading } = useQuery<{ jobs: CronJob[]; status: CronStatus }>({
    queryKey: ['/api/admin/cron/jobs'],
  });

  const { data: systemStatus, isLoading: statusLoading } = useQuery<CronStatus>({
    queryKey: ['/api/admin/cron/status'],
  });

  const triggerJobMutation = useMutation({
    mutationFn: async (jobName: string) => {
      const response = await fetch(`/api/admin/cron/trigger/${jobName}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to trigger job');
      }
      return response.json();
    },
    onSuccess: (data, jobName) => {
      toast({
        title: "Job Triggered",
        description: `Successfully triggered ${jobName}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/cron/jobs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/cron/status'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffMins = Math.round(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Soon';
    if (diffMins < 60) return `in ${diffMins}m`;
    if (diffMins < 1440) return `in ${Math.round(diffMins / 60)}h`;
    return `in ${Math.round(diffMins / 1440)}d`;
  };

  if (jobsLoading || statusLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center gap-2 mb-6">
          <Clock className="h-6 w-6" />
          <h1 className="text-3xl font-bold">Cron Job Management</h1>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const jobs = cronJobs?.jobs || [];
  const status = systemStatus || cronJobs?.status;

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center gap-2 mb-6">
        <Clock className="h-6 w-6" />
        <h1 className="text-3xl font-bold">Cron Job Management</h1>
      </div>

      {/* System Status Overview */}
      {status && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className={`p-3 rounded-full ${status.schedulerActive ? 'bg-green-100' : 'bg-red-100'}`}>
                {status.schedulerActive ? (
                  <CheckCircle className="h-6 w-6 text-green-600" />
                ) : (
                  <AlertCircle className="h-6 w-6 text-red-600" />
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Scheduler Status</p>
                <p className="text-2xl font-bold">
                  {status.schedulerActive ? 'Active' : 'Inactive'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-full bg-blue-100">
                <Activity className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Jobs</p>
                <p className="text-2xl font-bold">{status.totalJobs}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-full bg-green-100">
                <Play className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Jobs</p>
                <p className="text-2xl font-bold">{status.activeJobs}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-full bg-orange-100">
                <Clock className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Next Job</p>
                <p className="text-sm font-medium">
                  {status.nextJobName ? status.nextJobName : 'None scheduled'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {status.nextJobTime ? formatRelativeTime(status.nextJobTime) : ''}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Jobs List */}
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Scheduled Jobs</h2>
        
        {jobs.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <div className="text-center">
                <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Scheduled Jobs</h3>
                <p className="text-muted-foreground">
                  There are currently no cron jobs scheduled in the system.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {jobs.map((job) => (
              <Card key={job.name}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle className="text-lg">{job.name}</CardTitle>
                    <CardDescription>
                      Schedule: {job.cronTime} ({job.timezone})
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={job.isRunning ? "default" : "secondary"}>
                      {job.isRunning ? "Running" : "Idle"}
                    </Badge>
                    <Button
                      size="sm"
                      onClick={() => triggerJobMutation.mutate(job.name)}
                      disabled={triggerJobMutation.isPending}
                    >
                      <Play className="h-4 w-4 mr-1" />
                      Trigger
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Next Run</p>
                      <p className="font-medium">
                        {formatDateTime(job.nextRun)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatRelativeTime(job.nextRun)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Last Run</p>
                      <p className="font-medium">
                        {job.lastRun ? formatDateTime(job.lastRun) : 'Never'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}