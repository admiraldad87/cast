import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle, Bug, TrendingUp, FileText, Download, RefreshCw, Play, Square, Clock, CheckCircle, XCircle, Eye, ExternalLink, Target, Zap, MessageSquare, Trash2, Edit, Check, X } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface BugReport {
  id: string;
  type: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  location: string;
  aiAnalysis?: {
    recommendedFix: string;
    rootCause: string;
    impact: string;
  };
  priority?: number;
  screenshot?: string;
  timestamp: string;
  status?: 'open' | 'fixed' | 'verified';
  fixNotes?: string;
  fixedAt?: string;
  verified?: boolean;
  verifiedAt?: string;
}

interface TestingStats {
  totalReports: number;
  totalBugs: number;
  severityCounts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  averageBugsPerReport: number;
}

interface ExecutionStatus {
  isRunning: boolean;
  lastExecution: string | null;
  lastResult: {
    success: boolean;
    exitCode: number;
    output: string;
    timestamp: string;
  } | null;
  currentJobId: string | null;
}

interface DashboardData {
  overview: TestingStats;
  recentReports: any[];
  criticalIssues: BugReport[];
  highPriorityIssues: BugReport[];
}

interface DetailedReport {
  sessionInfo: {
    startTime: string;
    endTime: string;
    duration: number;
    totalBugs: number;
    testCoverage: string[];
  };
  bugSummary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  detailedBugs: BugReport[];
  recommendations: Array<{
    category: string;
    priority: string;
    action: string;
    bugs: string[];
  }>;
}

export default function TestingReports() {
  const { toast } = useToast();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [executionStatus, setExecutionStatus] = useState<ExecutionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSeverity, setSearchSeverity] = useState('all');
  const [searchType, setSearchType] = useState('all');
  const [searchResults, setSearchResults] = useState<BugReport[]>([]);
  const [bugTypes, setBugTypes] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'timestamp' | 'severity' | 'type' | 'status'>('timestamp');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedReport, setSelectedReport] = useState<DetailedReport | null>(null);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [executionLoading, setExecutionLoading] = useState(false);
  
  // Manual AI Testing Controls
  const [customTestType, setCustomTestType] = useState('');
  const [customTestInstructions, setCustomTestInstructions] = useState('');
  const [lastTestResults, setLastTestResults] = useState<any>(null);
  const [isManualTestRunning, setIsManualTestRunning] = useState(false);
  
  // Report management state
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [fixDialogOpen, setFixDialogOpen] = useState(false);
  const [selectedBug, setSelectedBug] = useState<{bug: BugReport, reportFilename: string} | null>(null);
  const [noteText, setNoteText] = useState('');
  const [fixNotes, setFixNotes] = useState('');
  
  // Tab state for main view
  const [activeTab, setActiveTab] = useState<'bugs' | 'patched' | 'verified'>('bugs');
  
  // Verification state
  const [verifyingBugId, setVerifyingBugId] = useState<string | null>(null);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    success: boolean;
    verified: boolean;
    message: string;
    details: any;
  } | null>(null);

  const predefinedTests = [
    {
      value: 'cast_creation',
      label: 'Cast Creation & Submission',
      instructions: 'Test the complete cast creation flow including image upload, description, location selection, and validation. Check for bugs in form handling, file upload, and database storage.'
    },
    {
      value: 'creator_following',
      label: 'Creator Following & Social Features',
      instructions: 'Test creator profile viewing, following/unfollowing functionality, creator content display, and social interactions. Verify notification systems and user engagement features.'
    },
    {
      value: 'tournament_management',
      label: 'Tournament Creation & Management',
      instructions: 'Test tournament creation, editing, participant management, payment processing, and tournament rules enforcement. Check admin controls and user participation flows.'
    },
    {
      value: 'payment_systems',
      label: 'Payment Processing (All Methods)',
      instructions: 'Test BASS Coins, PayPal, and Stripe payment flows. Verify transaction processing, error handling, refunds, and balance updates across all payment methods.'
    },
    {
      value: 'creek_explorer',
      label: 'Creek Explorer & Data',
      instructions: 'Test creek search, filtering, favorites, real-time data display, and creek details. Verify USGS data integration and location-based features.'
    },
    {
      value: 'admin_panels',
      label: 'Admin Controls & Management',
      instructions: 'Test all admin interfaces including user management, content moderation, system settings, and administrative controls. Verify permissions and security.'
    }
  ];

  useEffect(() => {
    loadDashboardData();
    loadExecutionStatus();
    // Poll status every 5 seconds
    const interval = setInterval(loadExecutionStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  // Re-sort search results when sort criteria change
  useEffect(() => {
    if (searchResults.length > 0) {
      const sortedBugs = sortBugs(searchResults);
      setSearchResults(sortedBugs);
    }
  }, [sortBy, sortOrder]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const response = await apiRequest('GET', '/admin/api/reports');
      console.log('Raw Response:', response);
      
      // Parse JSON if it's a Response object
      let data;
      if (response instanceof Response) {
        data = await response.json();
      } else {
        data = response;
      }
      
      console.log('Parsed data:', data);
      
      // Ensure we have an array
      data = Array.isArray(data) ? data : [];
      console.log('Processed data:', data);
      
      // Calculate overview stats
      const totalBugs = data.reduce((sum: number, report: any) => sum + (report.bugs?.length || 0), 0);
      const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
      
      data.forEach((report: any) => {
        report.bugs?.forEach((bug: any) => {
          if (severityCounts[bug.severity] !== undefined) {
            severityCounts[bug.severity]++;
          }
        });
      });
      
      setDashboardData({
        overview: {
          totalReports: data.length,
          totalBugs,
          severityCounts,
          averageBugsPerReport: data.length > 0 ? totalBugs / data.length : 0
        },
        recentReports: data.slice(0, 5),
        criticalIssues: data.flatMap((report: any) => report.bugs?.filter((bug: any) => bug.severity === 'critical') || []),
        highPriorityIssues: data.flatMap((report: any) => report.bugs?.filter((bug: any) => bug.severity === 'high') || [])
      });
      
      // Extract bug types for filter dropdown
      const types = new Set<string>();
      data.forEach(report => {
        report.detailedBugs?.forEach(bug => types.add(bug.type));
      });
      setBugTypes(Array.from(types));
      
    } catch (error) {
      console.error('Failed to load testing reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExecutionStatus = async () => {
    try {
      const status = await apiRequest('GET', '/admin/api/execution-status');
      setExecutionStatus(status);
    } catch (error) {
      console.error('Failed to load execution status:', error);
    }
  };

  // Sorting function for bug reports
  const sortBugs = (bugs: BugReport[]): BugReport[] => {
    return [...bugs].sort((a, b) => {
      // First priority: unverified bugs always come first
      const aVerified = a.verified || false;
      const bVerified = b.verified || false;
      
      if (aVerified !== bVerified) {
        return aVerified ? 1 : -1; // unverified (false) comes before verified (true)
      }
      
      // Then apply the selected sorting criteria
      let comparison = 0;
      
      switch (sortBy) {
        case 'timestamp':
          comparison = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
          break;
        case 'severity':
          const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          comparison = severityOrder[b.severity] - severityOrder[a.severity];
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type);
          break;
        case 'status':
          const statusOrder = { open: 2, fixed: 1 };
          comparison = (statusOrder[a.status || 'open'] || 2) - (statusOrder[b.status || 'open'] || 2);
          break;
        default:
          comparison = 0;
      }
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });
  };

  const triggerExecution = async () => {
    try {
      setExecutionLoading(true);
      const response = await apiRequest('POST', '/admin/api/execute');
      
      if (response.success) {
        await loadExecutionStatus();
        setTimeout(() => {
          loadDashboardData(); // Refresh data after execution
        }, 2000);
      } else {
        console.error('Failed to trigger execution:', response);
      }
    } catch (error) {
      console.error('Failed to trigger execution:', error);
    } finally {
      setExecutionLoading(false);
    }
  };

  const viewDetailedReport = async (report: any) => {
    try {
      // If we have a filename, fetch the full report
      if (typeof report === 'string') {
        const response = await fetch(`/admin/api/reports/${report}`);
        if (response.ok) {
          const fullReport = await response.json();
          setSelectedReport(fullReport);
          setShowReportDialog(true);
        }
      } else {
        // If we already have the report object, use it directly
        setSelectedReport(report);
        setShowReportDialog(true);
      }
    } catch (error) {
      console.error('Failed to load detailed report:', error);
    }
  };

  const performSearch = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('query', searchQuery);
      if (searchSeverity && searchSeverity !== 'all') params.append('severity', searchSeverity);
      if (searchType && searchType !== 'all') params.append('type', searchType);

      const response = await fetch(`/admin/api/bugs/search?${params}`);
      const bugs = await response.json();
      
      // Apply sorting to search results
      const sortedBugs = sortBugs(bugs);
      setSearchResults(sortedBugs);
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const verifyBug = async (filename: string, bugId: string, status: string) => {
    try {
      const response = await fetch(`/admin/api/reports/${filename}/bugs/${bugId}/verify`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      const result = await response.json();
      
      if (result.success) {
        toast({
          title: "Bug Status Updated",
          description: result.message || "Bug verification status updated successfully",
        });
        
        // Refresh the data to reflect changes
        loadDashboardData();
        if (selectedReport) {
          viewDetailedReport(selectedReport.filename || selectedReport.id);
        }
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update bug status",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Failed to verify bug:', error);
      toast({
        title: "Error",
        description: "Failed to update bug verification status",
        variant: "destructive",
      });
    }
  };

  const resetExecution = async () => {
    try {
      await apiRequest('POST', '/admin/api/reset-execution');
      await loadExecutionStatus();
      toast({
        title: "Execution Reset",
        description: "The testing system has been reset and is ready for new tests.",
      });
    } catch (error) {
      console.error('Reset failed:', error);
      toast({
        title: "Reset Failed",
        description: "Failed to reset the execution system.",
        variant: "destructive",
      });
    }
  };

  const handlePredefinedTest = (value: string) => {
    const test = predefinedTests.find(t => t.value === value);
    if (test) {
      setCustomTestType(test.label);
      setCustomTestInstructions(test.instructions);
    }
  };

  const runFullAudit = async () => {
    setIsManualTestRunning(true);
    try {
      const result = await apiRequest('POST', '/admin/api/testing/run-manual', {
        testType: 'full_platform_audit',
        instructions: 'Perform a comprehensive audit of all platform features including authentication, content creation, payment systems, admin controls, and user interactions. Test as a logged-in user and identify any bugs or issues.'
      });

      setLastTestResults(result);
      await loadDashboardData();
      toast({
        title: "Full Audit Complete",
        description: "Platform audit has finished. Check the results below.",
      });
    } catch (error) {
      console.error('Full audit failed:', error);
      toast({
        title: "Audit Failed",
        description: "Failed to run platform audit. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsManualTestRunning(false);
    }
  };

  const runManualTest = async () => {
    if (!customTestType || !customTestInstructions) return;
    
    setIsManualTestRunning(true);
    try {
      const result = await apiRequest('POST', '/admin/api/testing/run-manual', {
        testType: customTestType,
        instructions: customTestInstructions
      });

      setLastTestResults(result);
      await loadDashboardData();
      toast({
        title: "Manual Test Complete",
        description: "Custom test has finished. Check the results below.",
      });
    } catch (error) {
      console.error('Manual test failed:', error);
      toast({
        title: "Test Failed",
        description: "Failed to run manual test. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsManualTestRunning(false);
    }
  };

  // Report management functions
  const deleteReport = async (filename: string) => {
    try {
      const response = await fetch(`/admin/api/reports/${filename}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (response.ok) {
        await loadDashboardData();
      } else {
        console.error('Failed to delete report');
      }
    } catch (error) {
      console.error('Error deleting report:', error);
    }
  };

  const markBugAsFixed = async (reportFilename: string, bugId: string, notes?: string) => {
    try {
      const response = await fetch(`/admin/api/reports/${reportFilename}/bugs/${bugId}/fix`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ notes })
      });
      
      if (response.ok) {
        await loadDashboardData();
        setFixDialogOpen(false);
        setSelectedBug(null);
        setFixNotes('');
        
        // Show success toast
        toast({
          title: "Bug Marked as Fixed",
          description: `Bug "${bugId}" has been successfully marked as fixed.`,
          variant: "default",
        });
      } else {
        const errorData = await response.json();
        console.error('Failed to mark bug as fixed:', errorData);
        
        // Show error toast
        toast({
          title: "Failed to Mark Bug as Fixed",
          description: errorData.error || "An error occurred while marking the bug as fixed.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error marking bug as fixed:', error);
      
      // Show error toast
      toast({
        title: "Error",
        description: "Failed to mark bug as fixed. Please try again.",
        variant: "destructive",
      });
    }
  };

  const addBugNote = async (reportFilename: string, bugId: string, note: string) => {
    try {
      const response = await fetch(`/admin/api/reports/${reportFilename}/bugs/${bugId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note })
      });
      
      if (response.ok) {
        await loadDashboardData();
        setNoteDialogOpen(false);
        setSelectedBug(null);
        setNoteText('');
      } else {
        console.error('Failed to add note');
      }
    } catch (error) {
      console.error('Error adding note:', error);
    }
  };

  const handleVerifyFix = async (bug: any) => {
    setVerifyingBugId(bug.id);
    setIsManualTestRunning(true);
    
    try {
      // Perform specific verification based on bug type and location
      let verificationResult;
      
      if (bug.location && bug.location.includes('/api/')) {
        // For API endpoint bugs, test the specific endpoint
        const endpoint = bug.location.replace('http://localhost:5000', '');
        const expectedErrorCode = bug.description.match(/status (\d+)/)?.[1];
        
        try {
          const response = await fetch(`${endpoint}`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'application/json'
            }
          });
          
          const currentStatusCode = response.status;
          
          if (expectedErrorCode) {
            // If we expected a specific error code and it's different now, the bug is fixed
            if (currentStatusCode.toString() !== expectedErrorCode) {
              verificationResult = {
                success: true,
                verified: true,
                message: `Status changed from ${expectedErrorCode} to ${currentStatusCode}`,
                details: {
                  originalError: expectedErrorCode,
                  currentStatus: currentStatusCode,
                  endpoint: endpoint
                }
              };
            } else {
              verificationResult = {
                success: false,
                verified: false,
                message: `Still returning error ${currentStatusCode}`,
                details: {
                  originalError: expectedErrorCode,
                  currentStatus: currentStatusCode,
                  endpoint: endpoint
                }
              };
            }
          } else {
            // General check - if response is successful (2xx), bug is likely fixed
            verificationResult = {
              success: response.ok,
              verified: response.ok,
              message: response.ok ? `Endpoint now responds successfully (${currentStatusCode})` : `Still failing with status ${currentStatusCode}`,
              details: {
                currentStatus: currentStatusCode,
                endpoint: endpoint
              }
            };
          }
        } catch (fetchError) {
          verificationResult = {
            success: false,
            verified: false,
            message: `Network error: ${fetchError.message}`,
            details: { error: fetchError.message }
          };
        }
      } else {
        // For non-API bugs, run general testing
        const verificationInstructions = `
          Verify that the following bug has been fixed:
          
          Bug Type: ${bug.type}
          Description: ${bug.description}
          Location: ${bug.location}
          Severity: ${bug.severity}
          
          Please specifically test this functionality to confirm the bug no longer exists. 
          Focus your testing on the exact area where this bug was reported.
        `;

        const result = await apiRequest('POST', '/admin/api/testing/run-manual', {
          testType: 'bug_verification',
          instructions: verificationInstructions,
          bugId: bug.id
        });

        verificationResult = {
          success: result.success && result.bugs && result.bugs.length === 0,
          verified: result.success && result.bugs && result.bugs.length === 0,
          message: result.success && result.bugs && result.bugs.length === 0 
            ? "No issues found in verification test" 
            : "Issues still detected during verification",
          details: result
        };
      }

      setLastTestResults(verificationResult);
      
      // Show verification modal with clear results
      setVerificationResult(verificationResult);
      setVerificationModalOpen(true);
      
      if (verificationResult.verified) {
        await markBugAsVerified(bug);
      }
      
    } catch (error) {
      console.error('Verification error:', error);
      const errorResult = {
        success: false,
        verified: false,
        message: `Verification failed: ${error.message}`,
        details: { error: error.message }
      };
      setVerificationResult(errorResult);
      setVerificationModalOpen(true);
    } finally {
      setVerifyingBugId(null);
      setIsManualTestRunning(false);
    }
  };

  const markBugAsVerified = async (bug: any) => {
    try {
      // Find the report filename from the dashboardData
      let reportFilename = 'unknown';
      
      // Search through all reports to find which one contains this bug
      for (const report of dashboardData.recentReports) {
        const foundBug = report.bugs?.find((b: any) => b.id === bug.id);
        if (foundBug) {
          reportFilename = report.filename;
          break;
        }
      }
      
      await apiRequest('PATCH', `/admin/api/reports/${reportFilename}/bugs/${bug.id}/verify`, { 
        verified: true,
        verifiedAt: new Date().toISOString()
      });
      
      await loadDashboardData();
    } catch (error) {
      console.error('Error marking bug as verified:', error);
    }
  };

  const exportData = async () => {
    try {
      const response = await fetch('/admin/api/reports/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format: 'csv', filters: {} })
      });
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'testing-report.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const renderBugCard = (bug: BugReport) => {
    // Find the report that contains this bug
    const containingReport = dashboardData?.recentReports?.find(report => 
      report.detailedBugs?.some((reportBug: BugReport) => reportBug.id === bug.id)
    );

    // If no containing report found, try to find the most recent report as fallback
    const fallbackReport = !containingReport && dashboardData?.recentReports?.length ? 
      dashboardData.recentReports[0] : null;

    const reportToUse = containingReport || fallbackReport;

    return (
      <Card key={bug.id} className={`border-l-4 ${
        bug.severity === 'critical' ? 'border-l-red-500' :
        bug.severity === 'high' ? 'border-l-orange-500' :
        bug.severity === 'medium' ? 'border-l-yellow-500' : 'border-l-green-500'
      }`}>
        <CardContent className="p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <Badge className={getSeverityColor(bug.severity)}>
                  {bug.severity.toUpperCase()}
                </Badge>
                <span className="text-sm text-gray-600">
                  {bug.type?.replace(/_/g, ' ') || 'Unknown Type'}
                </span>
              </div>
              <h3 className="font-semibold mb-1">{bug.description || 'No description available'}</h3>
              <p className="text-sm text-gray-600 mb-2">
                Location: {bug.location || 'Location not specified'}
              </p>
              {bug.aiAnalysis && (
                <div className="mt-3 p-3 bg-blue-50 rounded-md">
                  <p className="text-sm font-medium text-blue-800">AI Recommendation:</p>
                  <p className="text-sm text-blue-700">{bug.aiAnalysis.recommendedFix}</p>
                </div>
              )}
            </div>
            <div className="ml-4 text-right space-y-2">
              <div className="text-sm text-gray-600">
                Priority: {bug.priority || 'N/A'}
              </div>
              <div className="flex flex-col space-y-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => reportToUse ? viewDetailedReport(reportToUse) : null}
                  disabled={!reportToUse}
                  title={
                    containingReport ? "View detailed report containing this bug" :
                    fallbackReport ? "View most recent report (bug not found in specific report)" :
                    "No detailed report available"
                  }
                >
                  <Eye className="h-4 w-4 mr-2" />
                  {reportToUse ? "View Details" : "No Details Available"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p>Loading testing reports...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="h-6 w-6 text-orange-600" />
              <div>
                <h3 className="font-semibold text-orange-800">Testing Reports Server Not Available</h3>
                <p className="text-orange-700 mt-1">
                  The AI testing reports server is not running. To view testing reports:
                </p>
                <div className="mt-3 text-sm text-orange-600">
                  <p>1. Navigate to the testing-agent directory</p>
                  <p>2. Run: <code className="bg-orange-100 px-1 rounded">npm run admin</code></p>
                  <p>3. The dashboard will be available in this admin panel</p>
                </div>
                <Button 
                  onClick={loadDashboardData} 
                  className="mt-4" 
                  variant="outline"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry Connection
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">AI Testing Reports</h1>
          <p className="text-gray-600 text-sm sm:text-base">Automated bug discovery and analysis dashboard</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button onClick={loadDashboardData} variant="outline" className="w-full sm:w-auto">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={exportData} className="w-full sm:w-auto">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button 
            onClick={() => window.open('/admin/documentation/', '_blank')}
            variant="outline"
            className="w-full sm:w-auto"
          >
            <FileText className="h-4 w-4 mr-2" />
            Documentation
          </Button>
        </div>
      </div>

      {/* Status Dashboard */}
      <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${
              executionStatus?.isRunning ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
            }`} />
            <span>Execution Status</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-full ${
                executionStatus?.isRunning ? 'bg-green-100' : 'bg-gray-100'
              }`}>
                {executionStatus?.isRunning ? (
                  <RefreshCw className="h-5 w-5 text-green-600 animate-spin" />
                ) : (
                  <Square className="h-5 w-5 text-gray-600" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium">Current Status</p>
                <p className={`text-lg font-bold ${
                  executionStatus?.isRunning ? 'text-green-600' : 'text-gray-600'
                }`}>
                  {executionStatus?.isRunning ? 'Running' : 'Stopped'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-full bg-blue-100">
                <Clock className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium">Last Execution</p>
                <p className="text-sm text-gray-600">
                  {executionStatus?.lastExecution 
                    ? new Date(executionStatus.lastExecution).toLocaleString()
                    : 'Never'
                  }
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-full ${
                executionStatus?.lastResult?.success ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {executionStatus?.lastResult?.success ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium">Last Result</p>
                <p className={`text-sm ${
                  executionStatus?.lastResult?.success ? 'text-green-600' : 'text-red-600'
                }`}>
                  {executionStatus?.lastResult 
                    ? (executionStatus.lastResult.success ? 'Success' : 'Failed')
                    : 'No data'
                  }
                </p>
              </div>
            </div>

            <div className="flex items-center">
              <Button
                onClick={triggerExecution}
                disabled={executionStatus?.isRunning || executionLoading}
                className="w-full"
              >
                {executionLoading ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 mr-2" />
                )}
                {executionStatus?.isRunning ? 'Running...' : 'Run Tests'}
              </Button>
            </div>
          </div>

          {executionStatus?.lastResult?.output && (
            <div className="mt-4 p-3 bg-gray-50 rounded-md">
              <p className="text-sm font-medium mb-2">Last Execution Output:</p>
              <pre className="text-xs text-gray-700 whitespace-pre-wrap max-h-32 overflow-y-auto">
                {executionStatus.lastResult.output}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-full">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Reports</p>
                <p className="text-2xl font-bold">{dashboardData.overview.totalReports}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-100 rounded-full">
                <Bug className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Bugs</p>
                <p className="text-2xl font-bold">
                  {(() => {
                    let activeBugsCount = 0;
                    dashboardData.recentReports.forEach(report => {
                      (report.bugs || []).forEach(bug => {
                        if (bug.status !== 'fixed' && bug.status !== 'verified') activeBugsCount++;
                      });
                    });
                    return activeBugsCount;
                  })()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-100 rounded-full">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Critical Issues</p>
                <p className="text-2xl font-bold">
                  {dashboardData.overview.severityCounts.critical + dashboardData.overview.severityCounts.high}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-emerald-100 rounded-full">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Patched Bugs</p>
                <p className="text-2xl font-bold">
                  {(() => {
                    let patchedCount = 0;
                    dashboardData.recentReports.forEach(report => {
                      (report.bugs || []).forEach(bug => {
                        if (bug.status === 'fixed') patchedCount++;
                      });
                    });
                    return patchedCount;
                  })()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 rounded-full">
                <CheckCircle className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Verified Bugs</p>
                <p className="text-2xl font-bold">
                  {(() => {
                    let verifiedBugsCount = 0;
                    dashboardData.recentReports.forEach(report => {
                      (report.bugs || []).forEach(bug => {
                        if (bug.status === 'verified') verifiedBugsCount++;
                      });
                    });
                    return verifiedBugsCount;
                  })()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-full">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Avg per Report</p>
                <p className="text-2xl font-bold">{dashboardData.overview.averageBugsPerReport}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="critical" className="space-y-4">
        <TabsList>
          <TabsTrigger value="critical">Critical Issues</TabsTrigger>
          <TabsTrigger value="bugs">Bugs</TabsTrigger>
          <TabsTrigger value="reports">All Reports</TabsTrigger>
          <TabsTrigger value="manual">Manual Testing</TabsTrigger>
          <TabsTrigger value="search">Search & Filter</TabsTrigger>
        </TabsList>

        <TabsContent value="critical" className="space-y-4">
          <h2 className="text-xl font-semibold">Critical & High Priority Issues by Report</h2>
          <div className="space-y-6">
            {dashboardData.recentReports
              .filter(report => {
                const reportBugs = report.detailedBugs || [];
                return reportBugs.some(bug => 
                  (bug.severity === 'critical' || bug.severity === 'high') && bug.status !== 'fixed'
                );
              })
              .map((report, index) => {
                const criticalAndHighBugs = (report.bugs || []).filter(
                  bug => (bug.severity === 'critical' || bug.severity === 'high') && bug.status !== 'fixed'
                );
                
                return (
                  <Card key={index} className="border-l-4 border-l-red-500">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge className="bg-red-100 text-red-800">
                              REPORT: {criticalAndHighBugs.length} CRITICAL/HIGH ISSUES
                            </Badge>
                            <span className="text-sm text-gray-600">
                              {report.timestamp 
                                ? new Date(report.timestamp).toLocaleString()
                                : 'Unknown Date'
                              }
                            </span>
                          </div>
                          <h3 className="font-semibold mb-1">
                            Test Session Report - {report.summary?.bugsFound || report.bugs?.length || 0} Total Bugs
                          </h3>
                          <p className="text-sm text-gray-600 mb-2">
                            Duration: {report.summary?.duration 
                              ? Math.round(report.summary.duration / 1000) 
                              : 0
                            }s
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => viewDetailedReport(report)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Full Report
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => deleteReport(report.filename)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Report
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <h4 className="font-medium text-gray-700">Critical & High Priority Issues:</h4>
                        {criticalAndHighBugs.map((bug, bugIndex) => (
                          <div key={bugIndex} className={`p-3 rounded-md border-l-4 ${
                            bug.severity === 'critical' ? 'border-l-red-500 bg-red-50' :
                            'border-l-orange-500 bg-orange-50'
                          }`}>
                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                  <Badge className={getSeverityColor(bug.severity)}>
                                    {bug.severity.toUpperCase()}
                                  </Badge>
                                  {bug.status === 'fixed' && (
                                    <Badge className="bg-green-100 text-green-800 border-green-300">
                                      PATCHED
                                    </Badge>
                                  )}
                                  <span className="text-xs sm:text-sm text-gray-600">
                                    {bug.type?.replace(/_/g, ' ') || 'Unknown Type'}
                                  </span>
                                </div>
                                <p className="font-medium mb-1 text-sm sm:text-base">{bug.description || 'No description available'}</p>
                                <p className="text-xs sm:text-sm text-gray-600">
                                  Location: {bug.location || 'Location not specified'}
                                </p>
                                {bug.aiAnalysis && (
                                  <div className="mt-2 p-2 bg-blue-50 rounded-md">
                                    <p className="text-xs sm:text-sm font-medium text-blue-800">AI Recommendation:</p>
                                    <p className="text-xs sm:text-sm text-blue-700">
                                      {typeof bug.aiAnalysis.recommendedFix === 'string' 
                                        ? bug.aiAnalysis.recommendedFix 
                                        : typeof bug.aiAnalysis.recommendedFix === 'object'
                                        ? JSON.stringify(bug.aiAnalysis.recommendedFix, null, 2)
                                        : 'No recommendation available'
                                      }
                                    </p>
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-col space-y-2 lg:ml-4">
                                <div className="text-xs sm:text-sm text-gray-600">
                                  Priority: {bug.priority || 'N/A'}
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2 lg:space-x-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedBug({ bug, reportFilename: report.filename });
                                      setFixDialogOpen(true);
                                    }}
                                  >
                                    <Check className="h-3 w-3 mr-1" />
                                    Fix
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedBug({ bug, reportFilename: report.filename });
                                      setNoteDialogOpen(true);
                                    }}
                                  >
                                    <MessageSquare className="h-3 w-3 mr-1" />
                                    Note
                                  </Button>
                                  {bug.status !== 'verified' && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="border-green-200 text-green-700 hover:bg-green-50"
                                      onClick={() => verifyBug(report.filename, bug.id, 'verified')}
                                    >
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      Verify
                                    </Button>
                                  )}
                                  {bug.status === 'verified' && (
                                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      Verified
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            }
            
            {dashboardData.recentReports.filter(report => {
              const reportBugs = report.bugs || [];
              return reportBugs.some(bug => bug.severity === 'critical' || bug.severity === 'high');
            }).length === 0 && (
              <Card>
                <CardContent className="p-8 text-center">
                  <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Critical or High Priority Issues</h3>
                  <p className="text-gray-600">No reports contain critical or high priority issues at this time.</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="bugs" className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Bug Management</h2>
            <div className="flex space-x-2">
              <button
                onClick={() => setActiveTab('bugs')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  activeTab === 'bugs'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Active Bugs
              </button>
              <button
                onClick={() => setActiveTab('patched')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  activeTab === 'patched'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Patched
              </button>
              <button
                onClick={() => setActiveTab('verified')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  activeTab === 'verified'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Verified
              </button>
            </div>
          </div>
          <div className="space-y-4">
            {(() => {
              // Create a map to deduplicate bugs by ID and track which reports found them
              const bugMap = new Map();
              
              dashboardData.recentReports.forEach(report => {
                (report.bugs || []).forEach(bug => {
                  const bugId = bug.id || `${bug.type}-${bug.description}`.slice(0, 50);
                  if (bugMap.has(bugId)) {
                    bugMap.get(bugId).foundInReports.push({
                      reportId: report.id,
                      filename: report.filename,
                      timestamp: report.timestamp
                    });
                  } else {
                    bugMap.set(bugId, {
                      ...bug,
                      bugId,
                      foundInReports: [{
                        reportId: report.id,
                        filename: report.filename,
                        timestamp: report.timestamp
                      }],
                      occurrenceCount: 1
                    });
                  }
                });
              });

              const allBugs = Array.from(bugMap.values()).sort((a, b) => {
                const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
                return severityOrder[a.severity] - severityOrder[b.severity];
              });

              // Filter bugs based on active tab
              const filteredBugs = allBugs.filter(bug => {
                const isPatched = bug.status === 'fixed';
                const isVerified = bug.status === 'verified';
                
                if (activeTab === 'patched') {
                  return isPatched;
                } else if (activeTab === 'verified') {
                  return isVerified;
                } else {
                  // Active bugs: not fixed and not verified
                  return !isPatched && !isVerified;
                }
              });

              if (filteredBugs.length === 0) {
                return (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <Bug className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        {activeTab === 'patched' ? 'No Patched Bugs' : 'No Active Bugs'}
                      </h3>
                      <p className="text-gray-600">
                        {activeTab === 'patched' 
                          ? 'No bugs have been marked as patched yet.'
                          : 'No active bugs found in the testing reports.'
                        }
                      </p>
                    </CardContent>
                  </Card>
                );
              }

              return filteredBugs.map((bug, index) => (
                <Card key={bug.bugId} className={`border-l-4 ${
                  bug.severity === 'critical' ? 'border-l-red-500' :
                  bug.severity === 'high' ? 'border-l-orange-500' :
                  bug.severity === 'medium' ? 'border-l-yellow-500' :
                  'border-l-green-500'
                }`}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <Badge className={getSeverityColor(bug.severity)}>
                            {bug.severity.toUpperCase()}
                          </Badge>
                          {bug.status === 'fixed' && (
                            <Badge className="bg-green-100 text-green-800 border-green-300">
                              PATCHED
                            </Badge>
                          )}
                          {bug.verified && (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">
                              VERIFIED
                            </Badge>
                          )}
                          <Badge variant="outline">
                            {bug.type?.replace(/_/g, ' ') || 'Unknown Type'}
                          </Badge>
                          <Badge variant="secondary">
                            Found {bug.foundInReports.length} time{bug.foundInReports.length !== 1 ? 's' : ''}
                          </Badge>
                        </div>
                        <h3 className="font-semibold mb-2 text-lg">
                          {bug.description || 'No description available'}
                        </h3>
                        <p className="text-sm text-gray-600 mb-3">
                          Location: {bug.location || 'Location not specified'}
                        </p>
                        
                        {bug.aiAnalysis && (
                          <div className="mb-3 p-3 bg-blue-50 rounded-md">
                            <p className="text-sm font-medium text-blue-800 mb-2">AI Recommendation:</p>
                            {typeof bug.aiAnalysis.recommendedFix === 'string' ? (
                              <p className="text-sm text-blue-700">{bug.aiAnalysis.recommendedFix}</p>
                            ) : typeof bug.aiAnalysis.recommendedFix === 'object' ? (
                              <div className="space-y-2">
                                {bug.aiAnalysis.recommendedFix.immediate && (
                                  <div>
                                    <p className="text-xs font-semibold text-blue-800 mb-1">Immediate Actions:</p>
                                    <ul className="text-xs text-blue-700 list-disc list-inside space-y-1">
                                      {bug.aiAnalysis.recommendedFix.immediate.map((action, idx) => (
                                        <li key={idx}>{action}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {bug.aiAnalysis.recommendedFix.shortTerm && (
                                  <div>
                                    <p className="text-xs font-semibold text-blue-800 mb-1">Short-term Actions:</p>
                                    <ul className="text-xs text-blue-700 list-disc list-inside space-y-1">
                                      {bug.aiAnalysis.recommendedFix.shortTerm.map((action, idx) => (
                                        <li key={idx}>{action}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {bug.aiAnalysis.recommendedFix.testing && (
                                  <div>
                                    <p className="text-xs font-semibold text-blue-800 mb-1">Testing Strategy:</p>
                                    <p className="text-xs text-blue-700">{bug.aiAnalysis.recommendedFix.testing}</p>
                                  </div>
                                )}
                                {(!bug.aiAnalysis.recommendedFix.immediate && !bug.aiAnalysis.recommendedFix.shortTerm && !bug.aiAnalysis.recommendedFix.testing) && (
                                  <pre className="text-xs text-blue-700 whitespace-pre-wrap">
                                    {JSON.stringify(bug.aiAnalysis.recommendedFix, null, 2)}
                                  </pre>
                                )}
                              </div>
                            ) : (
                              <p className="text-sm text-blue-700">No recommendation available</p>
                            )}
                          </div>
                        )}

                        <div className="border-t pt-3">
                          <p className="text-sm font-medium text-gray-700 mb-2">Found in Reports:</p>
                          <div className="space-y-1">
                            {bug.foundInReports.map((reportRef, idx) => (
                              <div key={idx} className="flex items-center justify-between text-xs bg-gray-50 p-2 rounded">
                                <span className="font-mono text-gray-600">
                                  {reportRef.filename || reportRef.reportId}
                                </span>
                                <span className="text-gray-500">
                                  {reportRef.timestamp ? new Date(reportRef.timestamp).toLocaleString() : 'Unknown date'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-col space-y-2 ml-4">
                        {bug.status === 'fixed' && !bug.verified && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleVerifyFix(bug)}
                            disabled={isManualTestRunning || verifyingBugId === bug.id}
                          >
                            <Target className="h-3 w-3 mr-1" />
                            {verifyingBugId === bug.id ? 'Testing...' : 'Verify Fix'}
                          </Button>
                        )}
                        {bug.status !== 'fixed' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedBug({ 
                                bug, 
                                reportFilename: bug.foundInReports[0]?.filename || 'unknown' 
                              });
                              setFixDialogOpen(true);
                            }}
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Mark Fixed
                          </Button>
                        )}
                        {bug.status !== 'verified' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-green-200 text-green-700 hover:bg-green-50"
                            onClick={() => verifyBug(bug.foundInReports[0]?.filename || 'unknown', bug.id, 'verified')}
                          >
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Verify
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedBug({ 
                              bug, 
                              reportFilename: bug.foundInReports[0]?.filename || 'unknown' 
                            });
                            setNoteDialogOpen(true);
                          }}
                        >
                          <MessageSquare className="h-3 w-3 mr-1" />
                          Add Note
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ));
            })()}
          </div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <h2 className="text-xl font-semibold">Recent Testing Reports</h2>
          <div className="space-y-4">
            {dashboardData.recentReports.map((report, index) => (
              <Card key={index} className="border-l-4 border-l-blue-500">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge className="bg-blue-100 text-blue-800">
                          TESTING REPORT
                        </Badge>
                        <span className="text-sm text-gray-600">
                          {report.timestamp 
                            ? new Date(report.timestamp).toLocaleString()
                            : 'Unknown Date'
                          }
                        </span>
                      </div>
                      <h3 className="font-semibold mb-1">
                        Test Session - {report.summary?.bugsFound || report.bugs?.length || 0} Bugs Found
                      </h3>
                      <p className="text-sm text-gray-600 mb-2">
                        Duration: {report.summary?.duration 
                          ? Math.round(report.summary.duration / 1000) 
                          : 0
                        }s
                      </p>
                      <div className="mt-3 p-3 bg-gray-50 rounded-md">
                        <div className="flex space-x-4">
                          <span className="text-sm text-red-600">
                            Critical: {report.bugs?.filter((bug: any) => bug.severity === 'critical').length || 0}
                          </span>
                          <span className="text-sm text-orange-600">
                            High: {report.bugs?.filter((bug: any) => bug.severity === 'high').length || 0}
                          </span>
                          <span className="text-sm text-yellow-600">
                            Medium: {report.bugs?.filter((bug: any) => bug.severity === 'medium').length || 0}
                          </span>
                          <span className="text-sm text-green-600">
                            Low: {report.bugs?.filter((bug: any) => bug.severity === 'low').length || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="ml-4 text-right space-y-2">
                      <div className="text-sm text-gray-600">
                        Total Issues: {report.bugs?.length || 0}
                      </div>
                      <div className="flex flex-col space-y-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => viewDetailedReport(report)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="manual" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Manual AI Testing Control</h2>
              <p className="text-muted-foreground">Direct the AI to test specific features and get real bug reports</p>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={runFullAudit} 
                disabled={isManualTestRunning}
                className="flex items-center gap-2"
              >
                {isManualTestRunning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                Full Platform Audit
              </Button>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Direct AI Testing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quick Test Templates</Label>
                  <Select onValueChange={handlePredefinedTest}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a predefined test..." />
                    </SelectTrigger>
                    <SelectContent>
                      {predefinedTests.map(test => (
                        <SelectItem key={test.value} value={test.value}>
                          {test.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Test Type</Label>
                  <Input
                    value={customTestType}
                    onChange={(e) => setCustomTestType(e.target.value)}
                    placeholder="e.g., cast_creation, payment_flow"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Custom Test Instructions</Label>
                <Textarea
                  value={customTestInstructions}
                  onChange={(e) => setCustomTestInstructions(e.target.value)}
                  placeholder="Describe what you want the AI to test. Be specific about the features, user flows, and potential issues to look for..."
                  rows={4}
                />
              </div>

              <div className="flex justify-between items-center">
                <div className="text-sm text-muted-foreground">
                  {isManualTestRunning && (
                    <div className="flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      AI testing in progress...
                    </div>
                  )}
                </div>
                <Button 
                  onClick={runManualTest}
                  disabled={!customTestType || !customTestInstructions || isManualTestRunning}
                  className="flex items-center gap-2"
                >
                  <Play className="h-4 w-4" />
                  Run Manual Test
                </Button>
              </div>

              {lastTestResults && (
                <Card className="border-green-200 bg-green-50">
                  <CardHeader>
                    <CardTitle className="text-green-800 flex items-center gap-2">
                      <CheckCircle className="h-5 w-5" />
                      Last Test Results
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-green-700">
                        Test ID: {lastTestResults.testId}
                      </p>
                      <p className="text-sm text-green-700">
                        Status: {lastTestResults.success ? 'Completed' : 'Failed'}
                      </p>
                      {lastTestResults.result && (
                        <div className="mt-3">
                          <p className="text-sm font-medium text-green-800">Results Summary:</p>
                          <pre className="text-xs text-green-700 whitespace-pre-wrap bg-white p-2 rounded border">
                            {JSON.stringify(lastTestResults.result, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="search" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Search & Filter Bugs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4">
                <Input
                  placeholder="Search description, type, location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Select value={searchSeverity} onValueChange={setSearchSeverity}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Severities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Severities</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={searchType} onValueChange={setSearchType}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {bugTypes.map(type => (
                      <SelectItem key={type} value={type}>
                        {type.replace(/_/g, ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={(value: 'timestamp' | 'severity' | 'type' | 'status') => setSortBy(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sort by..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="timestamp">Most Recent</SelectItem>
                    <SelectItem value="severity">Severity</SelectItem>
                    <SelectItem value="type">Bug Type</SelectItem>
                    <SelectItem value="status">Status</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sortOrder} onValueChange={(value: 'asc' | 'desc') => setSortOrder(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Order..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">High to Low</SelectItem>
                    <SelectItem value="asc">Low to High</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={performSearch}>Search</Button>
              </div>
            </CardContent>
          </Card>

          {searchResults.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-gray-600">Found {searchResults.length} bug(s)</p>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">Quick Sort:</span>
                  <Button 
                    variant={sortBy === 'timestamp' && sortOrder === 'desc' ? "default" : "outline"} 
                    size="sm"
                    onClick={() => {setSortBy('timestamp'); setSortOrder('desc');}}
                  >
                    Most Recent
                  </Button>
                  <Button 
                    variant={sortBy === 'severity' && sortOrder === 'desc' ? "default" : "outline"} 
                    size="sm"
                    onClick={() => {setSortBy('severity'); setSortOrder('desc');}}
                  >
                    Highest Priority
                  </Button>
                  <Button 
                    variant={sortBy === 'type' && sortOrder === 'asc' ? "default" : "outline"} 
                    size="sm"
                    onClick={() => {setSortBy('type'); setSortOrder('asc');}}
                  >
                    By Type
                  </Button>
                </div>
              </div>
              {searchResults.map(renderBugCard)}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Detailed Report Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>Detailed Test Report</span>
            </DialogTitle>
          </DialogHeader>
          
          {selectedReport && (
            <div className="space-y-6">
              {/* Session Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Session Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm font-medium">Start Time</p>
                      <p className="text-sm text-gray-600">
                        {(selectedReport as any).timestamp 
                          ? new Date((selectedReport as any).timestamp).toLocaleString()
                          : 'Not available'
                        }
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Test Type</p>
                      <p className="text-sm text-gray-600">
                        {(selectedReport as any).testType || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Duration</p>
                      <p className="text-sm text-gray-600">
                        {(selectedReport as any).summary?.duration 
                          ? Math.round((selectedReport as any).summary.duration / 1000) + 's'
                          : 'Not available'
                        }
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Total Bugs</p>
                      <p className="text-sm text-gray-600">
                        {(selectedReport as any).bugs?.length || 0}
                      </p>
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">Test Instructions</p>
                    <div className="bg-gray-50 p-3 rounded-md">
                      <p className="text-sm text-gray-700">
                        {(selectedReport as any).testConfig?.instructions || 'No instructions available'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Bug Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Bug Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-sm">Critical: {(selectedReport as any).bugs?.filter((bug: any) => bug.severity === 'critical').length || 0}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                      <span className="text-sm">High: {(selectedReport as any).bugs?.filter((bug: any) => bug.severity === 'high').length || 0}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-sm">Medium: {(selectedReport as any).bugs?.filter((bug: any) => bug.severity === 'medium').length || 0}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Low: {(selectedReport as any).bugs?.filter((bug: any) => bug.severity === 'low').length || 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Detailed Bugs */}
              <Card>
                <CardHeader>
                  <CardTitle>Detailed Bug Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(selectedReport as any).bugs?.length > 0 ? (
                      (selectedReport as any).bugs.map((bug: any) => (
                        <div key={bug.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center space-x-2">
                              <Badge className={getSeverityColor(bug.severity)}>
                                {bug.severity.toUpperCase()}
                              </Badge>
                              <span className="text-sm text-gray-600">
                                {bug.type.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <div className="text-sm text-gray-500">
                              Priority: {bug.priority || 'N/A'}
                            </div>
                          </div>
                          
                          <h4 className="font-semibold mb-2">{bug.description}</h4>
                          <p className="text-sm text-gray-600 mb-2">Location: {bug.location}</p>
                          
                          {bug.aiAnalysis && (
                            <div className="bg-blue-50 rounded-md p-3 mt-3">
                              <p className="text-sm font-medium text-blue-800 mb-1">AI Analysis:</p>
                              <p className="text-sm text-blue-700 mb-2">
                                <strong>Root Cause:</strong> {
                                  typeof bug.aiAnalysis.rootCause === 'string' 
                                    ? bug.aiAnalysis.rootCause 
                                    : typeof bug.aiAnalysis.rootCause === 'object'
                                    ? JSON.stringify(bug.aiAnalysis.rootCause, null, 2)
                                    : 'No root cause analysis available'
                                }
                              </p>
                              <p className="text-sm text-blue-700 mb-2">
                                <strong>Impact:</strong> {
                                  typeof bug.aiAnalysis.impact === 'string' 
                                    ? bug.aiAnalysis.impact 
                                    : typeof bug.aiAnalysis.impact === 'object'
                                    ? JSON.stringify(bug.aiAnalysis.impact, null, 2)
                                    : 'No impact analysis available'
                                }
                              </p>
                              <p className="text-sm text-blue-700">
                                <strong>Recommended Fix:</strong> {
                                  typeof bug.aiAnalysis.recommendedFix === 'string' 
                                    ? bug.aiAnalysis.recommendedFix 
                                    : typeof bug.aiAnalysis.recommendedFix === 'object'
                                    ? JSON.stringify(bug.aiAnalysis.recommendedFix, null, 2)
                                    : 'No recommendation available'
                                }
                              </p>
                            </div>
                          )}
                          

                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        No detailed bug information available
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle>AI Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {selectedReport.recommendations?.length > 0 ? (
                      selectedReport.recommendations.map((rec, index) => (
                        <div key={index} className="border rounded-lg p-4">
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge variant={rec.priority === 'High' ? 'destructive' : 
                                        rec.priority === 'Medium' ? 'default' : 'secondary'}>
                              {rec.priority} Priority
                            </Badge>
                            <span className="font-medium">{rec.category}</span>
                          </div>
                          <p className="text-sm text-gray-700 mb-2">{rec.action}</p>
                          <div className="text-xs text-gray-500">
                            Related bugs: {rec.bugs?.join(', ') || 'None specified'}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        No recommendations available
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Mark Bug as Fixed Dialog */}
      <Dialog open={fixDialogOpen} onOpenChange={setFixDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Bug as Fixed</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedBug && (
              <div className="p-3 bg-gray-50 rounded-md">
                <p className="font-medium">{selectedBug.bug.description}</p>
                <p className="text-sm text-gray-600">
                  Severity: {selectedBug.bug.severity} | Location: {selectedBug.bug.location}
                </p>
              </div>
            )}
            <div>
              <Label htmlFor="fix-notes">Fix Notes (Optional)</Label>
              <Textarea
                id="fix-notes"
                value={fixNotes}
                onChange={(e) => setFixNotes(e.target.value)}
                placeholder="Describe how this bug was fixed..."
                className="mt-1"
              />
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={() => {
                  if (selectedBug) {
                    markBugAsFixed(selectedBug.reportFilename, selectedBug.bug.id, fixNotes);
                  }
                }}
              >
                Mark as Fixed
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setFixDialogOpen(false);
                  setSelectedBug(null);
                  setFixNotes('');
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Bug Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Note to Bug</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedBug && (
              <div className="p-3 bg-gray-50 rounded-md">
                <p className="font-medium">{selectedBug.bug.description}</p>
                <p className="text-sm text-gray-600">
                  Severity: {selectedBug.bug.severity} | Location: {selectedBug.bug.location}
                </p>
              </div>
            )}
            <div>
              <Label htmlFor="bug-note">Note</Label>
              <Textarea
                id="bug-note"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add a note about this bug..."
                className="mt-1"
              />
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={() => {
                  if (selectedBug && noteText.trim()) {
                    addBugNote(selectedBug.reportFilename, selectedBug.bug.id, noteText);
                  }
                }}
                disabled={!noteText.trim()}
              >
                Add Note
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setNoteDialogOpen(false);
                  setSelectedBug(null);
                  setNoteText('');
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Verification Result Modal */}
      <Dialog open={verificationModalOpen} onOpenChange={setVerificationModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {verificationResult?.verified ? (
                <div className="flex items-center gap-2 text-green-600">
                  <div className="animate-bounce">
                    <Check className="h-6 w-6" />
                  </div>
                  Bug Fix Verified
                </div>
              ) : (
                <div className="flex items-center gap-2 text-red-600">
                  <div className="animate-pulse">
                    <XCircle className="h-6 w-6" />
                  </div>
                  Bug Still Present
                </div>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {verificationResult && (
              <>
                <div className={`p-4 rounded-lg border-l-4 ${
                  verificationResult.verified 
                    ? 'bg-green-50 border-l-green-500' 
                    : 'bg-red-50 border-l-red-500'
                }`}>
                  <div className="flex items-start gap-3">
                    {verificationResult.verified ? (
                      <div className="animate-spin-slow">
                        <Check className="h-8 w-8 text-green-500 animate-pulse" />
                      </div>
                    ) : (
                      <div className="animate-bounce">
                        <AlertTriangle className="h-8 w-8 text-red-500" />
                      </div>
                    )}
                    <div className="flex-1">
                      <p className={`font-medium ${
                        verificationResult.verified ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {verificationResult.message}
                      </p>
                      {verificationResult.details && (
                        <div className="mt-2 text-sm text-gray-600">
                          {verificationResult.details.endpoint && (
                            <p><strong>Endpoint:</strong> {verificationResult.details.endpoint}</p>
                          )}
                          {verificationResult.details.originalError && (
                            <p><strong>Original Error:</strong> {verificationResult.details.originalError}</p>
                          )}
                          {verificationResult.details.currentStatus && (
                            <p><strong>Current Status:</strong> {verificationResult.details.currentStatus}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="text-center">
                  <Button 
                    onClick={() => setVerificationModalOpen(false)}
                    className={verificationResult.verified ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-600 hover:bg-gray-700'}
                  >
                    {verificationResult.verified ? 'Excellent!' : 'Understood'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}