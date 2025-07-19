import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CheckCircle, XCircle, Eye, Clock, MapPin, User, MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface CreekReport {
  id: number;
  user_id: number | null;
  creek_id: number;
  creek_name: string;
  state_code: string;
  username: string | null;
  email: string | null;
  avatar_url: string | null;
  image_url: string;
  water_level: string;
  water_clarity: string;
  flow_rate: string;
  debris: string;
  notes: string | null;
  created_at: string;
  status: string;
}

export default function CreekReportsWidget() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedReport, setSelectedReport] = useState<CreekReport | null>(null);

  // Fetch pending creek reports
  const { data: pendingReports = [], isLoading } = useQuery<CreekReport[]>({
    queryKey: ['/api/admin/creek-reports/pending'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (reportId: number) =>
      apiRequest(`/api/admin/creek-reports/${reportId}/approve`, {
        method: 'POST',
      }),
    onSuccess: () => {
      toast({
        title: 'Report Approved',
        description: 'Creek report has been approved successfully.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/creek-reports/pending'] });
      setSelectedReport(null);
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to approve creek report.',
        variant: 'destructive',
      });
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({ reportId, reason }: { reportId: number; reason: string }) =>
      apiRequest(`/api/admin/creek-reports/${reportId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      toast({
        title: 'Report Rejected',
        description: 'Creek report has been rejected.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/creek-reports/pending'] });
      setSelectedReport(null);
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to reject creek report.',
        variant: 'destructive',
      });
    },
  });

  const formatWaterLevel = (level: string) => {
    return level.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="h-5 w-5 mr-2" />
            Pending Creek Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Clock className="h-5 w-5 mr-2" />
            Pending Creek Reports
          </div>
          <Badge variant={pendingReports.length > 0 ? 'destructive' : 'outline'}>
            {pendingReports.length} pending
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {pendingReports.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
            <p>No pending creek reports</p>
            <p className="text-sm">All reports have been reviewed</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingReports.slice(0, 5).map((report) => (
              <div key={report.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <img
                    src={report.image_url}
                    alt="Creek conditions"
                    className="w-12 h-12 object-cover rounded"
                  />
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="font-medium">{report.creek_name}</p>
                      {report.user_id ? (
                        <Badge variant="outline" className="text-xs">
                          <User className="h-3 w-3 mr-1" />
                          {report.username}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          Anonymous
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      <span>{report.state_code}</span>
                      <span>•</span>
                      <span>{formatWaterLevel(report.water_level)}</span>
                      <span>•</span>
                      <span>{formatDate(report.created_at)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedReport(report)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Review
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Creek Report Review</DialogTitle>
                      </DialogHeader>
                      {selectedReport && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <img
                              src={selectedReport.image_url}
                              alt="Creek conditions"
                              className="w-full h-48 object-cover rounded"
                            />
                            <div className="space-y-3">
                              <div>
                                <h3 className="font-medium">{selectedReport.creek_name}</h3>
                                <p className="text-sm text-muted-foreground">{selectedReport.state_code}</p>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                  <span className="font-medium">Water Level:</span>
                                  <p>{formatWaterLevel(selectedReport.water_level)}</p>
                                </div>
                                <div>
                                  <span className="font-medium">Clarity:</span>
                                  <p>{formatWaterLevel(selectedReport.water_clarity)}</p>
                                </div>
                                <div>
                                  <span className="font-medium">Flow Rate:</span>
                                  <p>{formatWaterLevel(selectedReport.flow_rate)}</p>
                                </div>
                                <div>
                                  <span className="font-medium">Debris:</span>
                                  <p>{formatWaterLevel(selectedReport.debris)}</p>
                                </div>
                              </div>
                              {selectedReport.user_id ? (
                                <div>
                                  <span className="font-medium">Submitted by:</span>
                                  <p className="text-sm">{selectedReport.username}</p>
                                </div>
                              ) : (
                                <Badge variant="secondary">Anonymous Report</Badge>
                              )}
                            </div>
                          </div>
                          {selectedReport.notes && (
                            <div>
                              <span className="font-medium flex items-center">
                                <MessageSquare className="h-4 w-4 mr-1" />
                                Notes:
                              </span>
                              <p className="text-sm bg-muted p-3 rounded mt-1">{selectedReport.notes}</p>
                            </div>
                          )}
                          <div className="flex justify-end space-x-2">
                            <Button
                              variant="destructive"
                              onClick={() => rejectMutation.mutate({ 
                                reportId: selectedReport.id, 
                                reason: 'Reviewed by admin' 
                              })}
                              disabled={rejectMutation.isPending}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Reject
                            </Button>
                            <Button
                              onClick={() => approveMutation.mutate(selectedReport.id)}
                              disabled={approveMutation.isPending}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Approve
                            </Button>
                          </div>
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            ))}
            {pendingReports.length > 5 && (
              <div className="text-center pt-2">
                <p className="text-sm text-muted-foreground">
                  +{pendingReports.length - 5} more reports pending review
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}