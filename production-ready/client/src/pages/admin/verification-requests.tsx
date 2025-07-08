import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, Check, X, ExternalLink, Info, Search, ShieldX } from "lucide-react";
import { format } from "date-fns";

// Type for the verification request
type VerificationRequest = {
  id: number;
  userId: number;
  creatorId: number;
  verificationCode: string;
  status: "pending" | "approved" | "rejected";
  socialMediaLinks: {
    youtube?: string;
    tiktok?: string;
    instagram?: string;
    facebook?: string;
    twitter?: string;
  };
  adminNotes?: string;
  verifiedAt?: string;
  rejectedAt?: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: number;
    username: string;
    email: string;
  };
  creator: {
    id: number;
    creator_channel_name: string;
  };
};

export default function VerificationRequestsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<"pending" | "approved" | "rejected">("pending");
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [isUnverifyDialogOpen, setIsUnverifyDialogOpen] = useState(false);

  // Fetch verification requests
  const { data: requests, isLoading, error } = useQuery<VerificationRequest[]>({
    queryKey: ["/api/admin/verification-requests", activeTab],
    queryFn: async () => {
      const response = await fetch(`/api/admin/verification-requests?status=${activeTab}`);
      if (!response.ok) {
        throw new Error("Failed to fetch verification requests");
      }
      return response.json();
    },
  });

  // Approve request mutation
  const approveMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await fetch(`/api/admin/verification-requests/${requestId}/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ adminNotes }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to approve request");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Request approved",
        description: "The verification request has been approved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/verification-requests"] });
      setIsApproveDialogOpen(false);
      setIsDetailsOpen(false);
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Approval failed",
        description: error instanceof Error ? error.message : "Failed to approve request",
      });
    },
  });

  // Reject request mutation
  const rejectMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await fetch(`/api/admin/verification-requests/${requestId}/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ adminNotes }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to reject request");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Request rejected",
        description: "The verification request has been rejected.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/verification-requests"] });
      setIsRejectDialogOpen(false);
      setIsDetailsOpen(false);
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Rejection failed",
        description: error instanceof Error ? error.message : "Failed to reject request",
      });
    },
  });

  // Manual verification check mutation
  const checkVerificationMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await fetch(`/api/admin/verification-requests/${requestId}/check`, {
        method: "POST",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to check verification");
      }

      return response.json();
    },
    onSuccess: (data) => {
      if (data.verified) {
        toast({
          title: "Verification confirmed",
          description: data.message || "The verification code was found in the social media profile.",
        });
        
        // If it's a TikTok verification, show an info dialog
        if (data.socialMediaChecked === "TikTok") {
          // Update the admin notes with verification info
          setAdminNotes(prev => 
            `${prev ? prev + "\n\n" : ""}TikTok verification checked on ${new Date().toLocaleString()}:\n${data.message}`
          );
        }
      } else {
        toast({
          variant: "default",
          title: "Verification not found",
          description: data.message || "The verification code was not found in the social media profile.",
        });
      }
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Check failed",
        description: error instanceof Error ? error.message : "Failed to check verification",
      });
    },
  });
  
  // Unverify creator mutation
  const unverifyCreatorMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const response = await fetch(`/api/admin/creators/${creatorId}/unverify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ adminNotes }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to unverify creator");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Creator unverified",
        description: "The creator has been unverified and ownership has been removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/verification-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      setIsUnverifyDialogOpen(false);
      setIsDetailsOpen(false);
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Unverify failed",
        description: error instanceof Error ? error.message : "Failed to unverify creator",
      });
    },
  });

  // Handle view details
  const handleViewDetails = (request: VerificationRequest) => {
    setSelectedRequest(request);
    setAdminNotes(request.adminNotes || "");
    setIsDetailsOpen(true);
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value as "pending" | "approved" | "rejected");
  };

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return format(new Date(dateString), "MMM d, yyyy h:mm a");
  };

  // Render status badge
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">Pending</Badge>;
      case "approved":
        return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">Approved</Badge>;
      case "rejected":
        return <Badge variant="outline" className="bg-red-100 text-red-800 border-red-300">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="container py-8">
        <Card>
          <CardHeader>
            <CardTitle>Verification Requests</CardTitle>
            <CardDescription>Loading verification requests...</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center py-10">
            <div className="animate-pulse flex space-x-4">
              <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
              <div className="flex-1 space-y-4 py-1">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-8">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>Failed to load verification requests</CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                There was an error loading the verification requests. Please try again.
              </AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <Card>
        <CardHeader>
          <CardTitle>Creator Verification Requests</CardTitle>
          <CardDescription>
            Manage verification requests from creators claiming their pages
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList className="mb-4">
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="rejected">Rejected</TabsTrigger>
            </TabsList>
            
            <TabsContent value="pending">
              {requests && requests.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Creator</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.creator.creator_channel_name}</TableCell>
                        <TableCell>{request.user.username}</TableCell>
                        <TableCell>{formatDate(request.createdAt)}</TableCell>
                        <TableCell>{renderStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleViewDetails(request)}
                            >
                              Details
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  <p>No pending verification requests</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="approved">
              {requests && requests.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Creator</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Approved Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.creator.creator_channel_name}</TableCell>
                        <TableCell>{request.user.username}</TableCell>
                        <TableCell>{formatDate(request.verifiedAt)}</TableCell>
                        <TableCell>{renderStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewDetails(request)}
                          >
                            Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  <p>No approved verification requests</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="rejected">
              {requests && requests.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Creator</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Rejected Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.creator.creator_channel_name}</TableCell>
                        <TableCell>{request.user.username}</TableCell>
                        <TableCell>{formatDate(request.rejectedAt)}</TableCell>
                        <TableCell>{renderStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewDetails(request)}
                          >
                            Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  <p>No rejected verification requests</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Verification Request Details</DialogTitle>
            <DialogDescription>
              Review the verification request information
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Creator</h3>
                  <p className="text-base">{selectedRequest.creator.creator_channel_name}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Requested By</h3>
                  <p className="text-base">{selectedRequest.user.username} ({selectedRequest.user.email})</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Request Date</h3>
                  <p className="text-base">{formatDate(selectedRequest.createdAt)}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Status</h3>
                  <div className="mt-1">{renderStatusBadge(selectedRequest.status)}</div>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">Verification Code</h3>
                <code className="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm">
                  {selectedRequest.verificationCode}
                </code>
                <p className="text-xs text-muted-foreground mt-1">
                  This code should appear in the user's social media profile(s).
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">Social Media Links</h3>
                <div className="space-y-2">
                  {Object.entries(selectedRequest.socialMediaLinks).map(([platform, url]) => {
                    if (!url) return null;
                    return (
                      <div key={platform} className="flex items-center gap-2">
                        <span className="capitalize">{platform}:</span>
                        <a
                          href={url as string}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
                        >
                          {url as string}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">Admin Notes</h3>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about this verification request"
                  rows={3}
                  disabled={selectedRequest.status !== "pending"}
                />
              </div>

              <div className="flex justify-between">
                <div>
                  {selectedRequest.status === "pending" && (
                    <Button
                      variant="outline"
                      onClick={() => checkVerificationMutation.mutate(selectedRequest.id)}
                      disabled={checkVerificationMutation.isPending}
                    >
                      <Search className="h-4 w-4 mr-2" />
                      {checkVerificationMutation.isPending ? "Checking..." : "Check Verification"}
                    </Button>
                  )}
                </div>
                
                <div className="flex gap-2">
                  {selectedRequest.status === "pending" && (
                    <>
                      <Button 
                        variant="destructive" 
                        onClick={() => setIsRejectDialogOpen(true)}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                      <Button 
                        variant="default" 
                        onClick={() => setIsApproveDialogOpen(true)}
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                    </>
                  )}
                  
                  {selectedRequest.status === "approved" && (
                    <Button 
                      variant="destructive" 
                      onClick={() => setIsUnverifyDialogOpen(true)}
                    >
                      <ShieldX className="h-4 w-4 mr-2" />
                      Unverify Creator
                    </Button>
                  )}
                  
                  <Button
                    variant="outline"
                    onClick={() => navigate(`/creator/${selectedRequest.creatorId}`)}
                  >
                    View Creator Page
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve Confirmation Dialog */}
      <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Verification Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this verification request?
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <p>This will:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Mark the creator as verified</li>
              <li>Assign ownership to the requesting user</li>
              <li>Grant the user access to manage this creator page</li>
            </ul>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsApproveDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => selectedRequest && approveMutation.mutate(selectedRequest.id)}
              disabled={approveMutation.isPending}
            >
              {approveMutation.isPending ? "Approving..." : "Approve Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Confirmation Dialog */}
      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Verification Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to reject this verification request?
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <p className="mb-2">Please provide a reason for rejection:</p>
            <Textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Reason for rejection"
              rows={3}
            />
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRejectDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => selectedRequest && rejectMutation.mutate(selectedRequest.id)}
              disabled={rejectMutation.isPending}
            >
              {rejectMutation.isPending ? "Rejecting..." : "Reject Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unverify Creator Confirmation Dialog */}
      <Dialog open={isUnverifyDialogOpen} onOpenChange={setIsUnverifyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unverify Creator</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove verification from this creator?
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <p>This will:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Remove verified status from the creator</li>
              <li>Remove ownership from the current user</li>
              <li>Allow the creator to be claimed by another user in the future</li>
            </ul>
            
            <Alert className="mt-4 bg-yellow-50 text-yellow-800 border-yellow-200">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>
                This action cannot be undone. The current owner will lose access to manage this creator page.
              </AlertDescription>
            </Alert>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsUnverifyDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => selectedRequest && unverifyCreatorMutation.mutate(selectedRequest.creatorId)}
              disabled={unverifyCreatorMutation.isPending}
            >
              {unverifyCreatorMutation.isPending ? "Processing..." : "Unverify Creator"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}