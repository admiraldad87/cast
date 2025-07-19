import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertTriangle, Bug, CheckCircle, Calendar, Clock, TrendingUp, PlayCircle, StopCircle, FileText, Plus, Edit, CheckSquare } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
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
  const [activeTab, setActiveTab] = useState<'bugs' | 'patched'>('bugs');
  
  // Loading states for individual actions
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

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
      instructions: 'Comprehensive testing of PayPal, Stripe, and BASS Coins payment systems. Test subscription workflows, one-time payments, refunds, and payment validation across all supported methods.'
    },
    {
      value: 'comment_system',
      label: 'Comments & Engagement',
      instructions: 'Test comment creation, editing, deletion, voting, and moderation features. Verify comment threading, notifications, and spam prevention measures.'
    },
    {
      value: 'creek_management',
      label: 'Creek & Location Data',
      instructions: 'Test creek information display, location-based search, creek depth data, and geographic filtering functionality. Verify data accuracy and display formatting.'
    },
    {
      value: 'comprehensive_endpoint_testing',
      label: 'Full API Testing Suite',
      instructions: 'Comprehensive testing of all API endpoints, commenting system, follow functionality, and known problematic areas'
    }
  ];

  useEffect(() => {
    console.log('Testing Reports component mounted, fetching data...');
    fetchDashboardData();
    fetchExecutionStatus();
    const interval = setInterval(fetchExecutionStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const refreshAdminToken = async () => {
    try {
      const response = await fetch('/api/jwt-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'monkey135!' })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.token || (data.success && data.token)) {
          const token = data.token;
          localStorage.setItem('authToken', token);
          localStorage.setItem('auth_token', token); // Also store in auth_token key
          return token;
        }
      }
      return null;
    } catch (error) {
      console.error('Failed to refresh token:', error);
      return null;
    }
  };

  const fetchDashboardData = async () => {
    try {
      let token = localStorage.getItem('authToken');
      
      const tryFetch = async (authToken: string) => {
        return await fetch('/admin/api/reports', {
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
          }
        });
      };
      
      let response = token ? await tryFetch(token) : null;
      
      // If no token or token invalid, refresh and try again
      if (!response || response.status === 403 || response.status === 401) {
        const newToken = await refreshAdminToken();
        if (newToken) {
          response = await tryFetch(newToken);
        } else {
          console.error('Failed to authenticate');
          setLoading(false);
          return;
        }
      }
      
      if (!response || !response.ok) {
        throw new Error(`HTTP error! status: ${response?.status || 'unknown'}`);
      }
      
      const data = await response.json();
      console.log('Fetched reports data:', data);
      
      // Check if data has the expected structure
      if (data.recentReports && Array.isArray(data.recentReports)) {
        // Data comes in the new format with overview and recentReports
        setReports(data.recentReports);
        setDashboardData({
          overview: data.overview,
          recentReports: data.recentReports,
          criticalIssues: extractCriticalIssues(data.recentReports),
          highPriorityIssues: extractHighPriorityIssues(data.recentReports)
        });
      } else if (Array.isArray(data)) {
        // Legacy format - data is direct array of reports
        setReports(data);
        const overview = calculateOverviewStats(data);
        const dashboardInfo = {
          overview,
          recentReports: data,
          criticalIssues: extractCriticalIssues(data),
          highPriorityIssues: extractHighPriorityIssues(data)
        };
        setDashboardData(dashboardInfo);
      } else {
        console.error('Unexpected data format:', data);
        setDashboardData({
          overview: { totalReports: 0, totalBugs: 0, severityCounts: { critical: 0, high: 0, medium: 0, low: 0 }, averageBugsPerReport: 0 },
          recentReports: [],
          criticalIssues: [],
          highPriorityIssues: []
        });
      }

      
    } catch (fetchError: any) {
      console.error('Failed to fetch dashboard data:', fetchError.message);
      // Set minimal dashboard data to prevent blank screen
      setDashboardData({
        overview: { totalReports: 0, totalBugs: 0, severityCounts: { critical: 0, high: 0, medium: 0, low: 0 }, averageBugsPerReport: 0 },
        recentReports: [],
        criticalIssues: [],
        highPriorityIssues: []
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchExecutionStatus = async () => {
    try {
      let token = localStorage.getItem('authToken');
      
      const tryFetch = async (authToken: string) => {
        return await fetch('/admin/api/execution-status', {
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
          }
        });
      };
      
      let response = token ? await tryFetch(token) : null;
      
      // If no token or token invalid, refresh and try again
      if (!response || response.status === 403 || response.status === 401) {
        const newToken = await refreshAdminToken();
        if (newToken) {
          response = await tryFetch(newToken);
        } else {
          console.error('Failed to authenticate for execution status');
          return;
        }
      }
      
      if (response && response.ok) {
        const data = await response.json();
        setExecutionStatus(data);
      }
    } catch (error: any) {
      console.error('Failed to fetch execution status:', error.message);
    }
  };

  const calculateOverviewStats = (reports: any[]): TestingStats => {
    let totalBugs = 0;
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    
    reports.forEach(report => {
      if (report.bugs) {
        totalBugs += report.bugs.length;
        report.bugs.forEach((bug: any) => {
          if (bug.severity && severityCounts.hasOwnProperty(bug.severity)) {
            severityCounts[bug.severity as keyof typeof severityCounts]++;
          }
        });
      }
    });

    return {
      totalReports: reports.length,
      totalBugs,
      severityCounts,
      averageBugsPerReport: reports.length > 0 ? Math.round((totalBugs / reports.length) * 10) / 10 : 0
    };
  };

  const extractCriticalIssues = (reports: any[]): BugReport[] => {
    const criticalBugs: BugReport[] = [];
    reports.forEach(report => {
      if (report.bugs) {
        report.bugs.forEach((bug: any) => {
          if (bug.severity === 'critical') {
            criticalBugs.push(bug);
          }
        });
      }
    });
    return criticalBugs.slice(0, 10);
  };

  const extractHighPriorityIssues = (reports: any[]): BugReport[] => {
    const highPriorityBugs: BugReport[] = [];
    reports.forEach(report => {
      if (report.bugs) {
        report.bugs.forEach((bug: any) => {
          if (bug.severity === 'high') {
            highPriorityBugs.push(bug);
          }
        });
      }
    });
    return highPriorityBugs.slice(0, 10);
  };

  const runManualTest = async () => {
    if (!customTestType || !customTestInstructions) {
      alert('Please select a test type and provide instructions');
      return;
    }

    setIsManualTestRunning(true);
    setExecutionLoading(true);

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/admin/api/run-manual-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          testType: customTestType,
          instructions: customTestInstructions,
          timestamp: new Date().toISOString()
        })
      });

      const result = await response.json();
      setLastTestResults(result);
      
      setTimeout(() => {
        fetchDashboardData();
        fetchExecutionStatus();
      }, 2000);
      
    } catch (error) {
      console.error('Failed to run manual test:', error);
    } finally {
      setIsManualTestRunning(false);
      setExecutionLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!selectedBug || !noteText.trim()) return;
    
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/admin/api/bug-note', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          bugId: selectedBug.bug.id,
          reportFilename: selectedBug.reportFilename,
          note: noteText,
          timestamp: new Date().toISOString()
        })
      });
      
      if (response.ok) {
        setNoteDialogOpen(false);
        fetchDashboardData();
        setNoteText('');
      } else {
        console.error('Failed to add note');
      }
    } catch (error) {
      console.error('Error adding note:', error);
    }
  };

  const handleMarkFixed = async () => {
    if (!selectedBug || !fixNotes.trim()) return;
    
    try {
      setLoadingStates(prev => ({ ...prev, [`mark-${selectedBug.bug.id}`]: true }));
      
      const token = localStorage.getItem('authToken');
      const response = await fetch('/admin/api/mark-fixed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          bugId: selectedBug.bug.id,
          reportFilename: selectedBug.reportFilename,
          fixNotes: fixNotes,
          timestamp: new Date().toISOString()
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        
        let message = "Bug marked as fixed successfully.";
        
        if (result.verification) {
          if (result.verification.isFixed) {
            message += " ✓ Verification test passed.";
          } else {
            message += " ⚠ Verification test failed - may need review.";
          }
        }
        
        toast({
          title: "Bug Fixed",
          description: message,
        });
        
        setFixDialogOpen(false);
        await fetchDashboardData();
        setFixNotes('');
      } else {
        throw new Error('Failed to mark bug as fixed');
      }
    } catch (error) {
      console.error('Error marking bug as fixed:', error);
      toast({
        title: "Error",
        description: "Failed to mark bug as fixed",
        variant: "destructive",
      });
    } finally {
      setLoadingStates(prev => ({ ...prev, [`mark-${selectedBug.bug.id}`]: false }));
    }
  };

  const markAsFixed = async (reportId: string, bugId: string) => {
    try {
      setLoadingStates(prev => ({ ...prev, [`mark-${bugId}`]: true }));
      
      const response = await fetch(`/admin/api/reports/${reportId}/bugs/${bugId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({ status: 'fixed' })
      });

      if (response.ok) {
        const result = await response.json();
        
        let message = "Bug marked as fixed successfully.";
        
        if (result.verification) {
          if (result.verification.isFixed) {
            message += " ✓ Verification test passed - fix confirmed.";
          } else {
            message += " ⚠ Verification test failed - fix may need review.";
          }
        }
        
        toast({
          title: "Bug Fixed",
          description: message,
        });
        
        await fetchDashboardData();
      } else {
        throw new Error('Failed to mark bug as fixed');
      }
    } catch (error) {
      console.error('Error marking bug as fixed:', error);
      toast({
        title: "Error",
        description: "Failed to mark bug as fixed",
        variant: "destructive",
      });
    } finally {
      setLoadingStates(prev => ({ ...prev, [`mark-${bugId}`]: false }));
    }
  };

  const getBugsByStatus = (status: string) => {
    if (!dashboardData || !dashboardData.recentReports) return [];
    
    const allBugs: any[] = [];
    
    try {
      dashboardData.recentReports.forEach((report: any) => {
        if (report && Array.isArray(report.bugs)) {
          report.bugs.forEach((bug: any) => {
            if (bug && bug.id) {
              const enhancedBug = { 
                ...bug, 
                reportFilename: report.filename || '',
                timestamp: bug.timestamp || report.timestamp || new Date().toISOString()
              };
              
              if (status === 'bugs' && bug.status !== 'fixed' && bug.status !== 'verified') {
                allBugs.push(enhancedBug);
              } else if (status === 'patched' && bug.status === 'fixed') {
                allBugs.push(enhancedBug);
              }
            }
          });
        }
      });
    } catch (error) {
      console.error('Error processing bugs by status:', error);
      return [];
    }
    
    return allBugs.sort((a, b) => {
      try {
        if (sortBy === 'timestamp') {
          const dateA = new Date(a.timestamp || 0).getTime();
          const dateB = new Date(b.timestamp || 0).getTime();
          return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
        }
        return 0;
      } catch (error) {
        console.error('Error sorting bugs:', error);
        return 0;
      }
    });
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const renderBugCard = (bug: any) => {
    if (!bug || !bug.id) {
      return null;
    }
    
    return (
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center space-x-2">
              <Badge className={getSeverityColor(bug.severity || 'low')}>
                {bug.severity || 'unknown'}
              </Badge>
              <Badge variant="outline">{bug.type || 'Unknown'}</Badge>
              {bug.status && (
                <Badge className={
                  bug.status === 'fixed' || bug.status === 'patched' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-gray-100 text-gray-800'
                }>
                  {bug.status}
                </Badge>
              )}
            </div>
            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectedBug({ bug, reportFilename: bug.reportFilename || '' });
                  setNoteDialogOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Note
              </Button>
              {bug.status !== 'fixed' && bug.status !== 'patched' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedBug({ bug, reportFilename: bug.reportFilename || '' });
                    setFixDialogOpen(true);
                  }}
                >
                  <CheckSquare className="h-4 w-4 mr-1" />
                  Mark Fixed
                </Button>
              )}
            </div>
          </div>
          
          <h4 className="font-medium mb-2">{bug.description || 'No description available'}</h4>
          
          {bug.location && (
            <p className="text-sm text-gray-600 mb-2">
              <strong>Location:</strong> {bug.location}
            </p>
          )}
          
          {bug.aiAnalysis && (
            <div className="bg-blue-50 p-3 rounded-lg mb-3">
              <h5 className="font-medium text-blue-900 mb-2">AI Analysis</h5>
              {typeof bug.aiAnalysis === 'string' ? (
                <p className="text-sm text-blue-800">{bug.aiAnalysis}</p>
              ) : (
                <>
                  {/* Handle nested rootCause object */}
                  {bug.aiAnalysis.rootCause && (
                    <div className="text-sm text-blue-800 mb-1">
                      <strong>Root Cause:</strong>
                      {typeof bug.aiAnalysis.rootCause === 'string' ? (
                        <span> {bug.aiAnalysis.rootCause}</span>
                      ) : bug.aiAnalysis.rootCause.primary ? (
                        <span> {bug.aiAnalysis.rootCause.primary}</span>
                      ) : (
                        <span> Complex root cause analysis available</span>
                      )}
                    </div>
                  )}
                  
                  {/* Handle nested recommendedFix object */}
                  {bug.aiAnalysis.recommendedFix && (
                    <div className="text-sm text-blue-800 mb-1">
                      <strong>Recommended Fix:</strong>
                      {typeof bug.aiAnalysis.recommendedFix === 'string' ? (
                        <span> {bug.aiAnalysis.recommendedFix}</span>
                      ) : bug.aiAnalysis.recommendedFix.immediateActions ? (
                        <span> {Array.isArray(bug.aiAnalysis.recommendedFix.immediateActions) 
                          ? (typeof bug.aiAnalysis.recommendedFix.immediateActions[0] === 'string' 
                             ? bug.aiAnalysis.recommendedFix.immediateActions[0] 
                             : 'Action steps available')
                          : 'Immediate actions required'}</span>
                      ) : bug.aiAnalysis.recommendedFix.technicalSteps ? (
                        <span> {Array.isArray(bug.aiAnalysis.recommendedFix.technicalSteps) 
                          ? (typeof bug.aiAnalysis.recommendedFix.technicalSteps[0] === 'string' 
                             ? bug.aiAnalysis.recommendedFix.technicalSteps[0] 
                             : 'Technical implementation steps available')
                          : 'Technical steps required'}</span>
                      ) : bug.aiAnalysis.recommendedFix.immediate ? (
                        <span> {Array.isArray(bug.aiAnalysis.recommendedFix.immediate) 
                          ? (typeof bug.aiAnalysis.recommendedFix.immediate[0] === 'string' 
                             ? bug.aiAnalysis.recommendedFix.immediate[0] 
                             : 'Steps available')
                          : (typeof bug.aiAnalysis.recommendedFix.immediate === 'string'
                             ? bug.aiAnalysis.recommendedFix.immediate
                             : 'Immediate action required')}</span>
                      ) : (
                        <span> Detailed fix recommendations available</span>
                      )}
                    </div>
                  )}
                  
                  {/* Handle nested impact object */}
                  {bug.aiAnalysis.impact && (
                    <div className="text-sm text-blue-800 mb-1">
                      <strong>Impact:</strong>
                      {typeof bug.aiAnalysis.impact === 'string' ? (
                        <span> {bug.aiAnalysis.impact}</span>
                      ) : bug.aiAnalysis.impact.userExperience ? (
                        <span> {bug.aiAnalysis.impact.userExperience}</span>
                      ) : (
                        <span> Impact analysis available</span>
                      )}
                    </div>
                  )}
                  
                  {/* Handle simple string fields */}
                  {bug.aiAnalysis.priority && typeof bug.aiAnalysis.priority === 'string' && (
                    <p className="text-sm text-blue-800 mb-1">
                      <strong>Priority:</strong> {bug.aiAnalysis.priority}
                    </p>
                  )}
                  {bug.aiAnalysis.recommendation && typeof bug.aiAnalysis.recommendation === 'string' && (
                    <p className="text-sm text-blue-800">
                      <strong>Recommendation:</strong> {bug.aiAnalysis.recommendation}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
          
          {bug.fixNotes && typeof bug.fixNotes === 'string' && (
            <div className="bg-green-50 p-3 rounded-lg mb-3">
              <h5 className="font-medium text-green-900 mb-2">Fix Notes</h5>
              <p className="text-sm text-green-800">{bug.fixNotes}</p>
              {bug.fixedAt && (
                <p className="text-xs text-green-600 mt-1">
                  Fixed: {new Date(bug.fixedAt).toLocaleString()}
                </p>
              )}
            </div>
          )}
          
          {bug.patchNote && typeof bug.patchNote === 'string' && (
            <div className="bg-purple-50 p-3 rounded-lg mb-3">
              <h5 className="font-medium text-purple-900 mb-2">Patch Notes</h5>
              <p className="text-sm text-purple-800">{bug.patchNote}</p>
              {bug.patchedAt && (
                <p className="text-xs text-purple-600 mt-1">
                  Patched: {new Date(bug.patchedAt).toLocaleString()}
                </p>
              )}
            </div>
          )}
          
          <div className="flex justify-between items-center text-sm text-gray-500">
            <span>{bug.timestamp ? new Date(bug.timestamp).toLocaleString() : 'Unknown time'}</span>
            <span>ID: {bug.id ? bug.id.slice(-8) : 'Unknown'}</span>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">Testing Reports</h1>
        <p>Loading dashboard data...</p>
        <div className="mt-4">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">AI Testing Reports Dashboard</h1>
        <div className="flex items-center space-x-3">
          {executionStatus?.isRunning && (
            <Badge className="bg-green-100 text-green-800">
              <div className="animate-pulse w-2 h-2 bg-green-500 rounded-full mr-2" />
              Testing in Progress
            </Badge>
          )}
        </div>
      </div>

      {/* Dashboard Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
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
                      (report.bugs || []).forEach((bug: any) => {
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
                      (report.bugs || []).forEach((bug: any) => {
                        if (bug.status === 'fixed' || bug.status === 'patched') patchedCount++;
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
              <div className="p-2 bg-green-100 rounded-full">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Avg per Report</p>
                <p className="text-2xl font-bold">
                  {dashboardData.overview.averageBugsPerReport || 
                   Math.round((dashboardData.overview.totalBugs || 0) / Math.max(dashboardData.overview.totalReports || 1, 1) * 10) / 10}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="bugs" className="space-y-4">
        <TabsList>
          <TabsTrigger value="bugs">Bugs</TabsTrigger>
          <TabsTrigger value="reports">All Reports</TabsTrigger>
          <TabsTrigger value="manual">Manual Testing</TabsTrigger>
        </TabsList>

        <TabsContent value="bugs" className="space-y-4">
          <div className="flex items-center space-x-4 mb-4">
            <div className="flex space-x-2">
              <Button
                variant={activeTab === 'bugs' ? 'default' : 'outline'}
                onClick={() => setActiveTab('bugs')}
              >
                Active Bugs ({getBugsByStatus('bugs').length})
              </Button>
              <Button
                variant={activeTab === 'patched' ? 'default' : 'outline'}
                onClick={() => setActiveTab('patched')}
              >
                Patched Bugs ({getBugsByStatus('patched').length})
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {(() => {
              try {
                const bugs = getBugsByStatus(activeTab);
                if (!bugs || bugs.length === 0) {
                  return (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <p className="text-gray-500">No {activeTab === 'bugs' ? 'active' : 'patched'} bugs found.</p>
                      </CardContent>
                    </Card>
                  );
                }
                
                return bugs.map((bug: any, index: number) => {
                  try {
                    return (
                      <div key={`${bug.id || 'bug'}-${index}`}>
                        {renderBugCard(bug)}
                      </div>
                    );
                  } catch (error) {
                    console.error('Error rendering bug card:', error);
                    return (
                      <Card key={`error-${index}`} className="border-red-200">
                        <CardContent className="p-4">
                          <p className="text-red-600">Error displaying bug data</p>
                        </CardContent>
                      </Card>
                    );
                  }
                });
              } catch (error) {
                console.error('Error getting bugs by status:', error);
                return (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <p className="text-red-600">Error loading bug data</p>
                    </CardContent>
                  </Card>
                );
              }
            })()}
          </div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="grid gap-4">
            {reports.map((report, idx) => (
              <Card key={idx}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold">{report.testType || 'Test Report'}</h3>
                      <p className="text-sm text-gray-600">{new Date(report.timestamp).toLocaleString()}</p>
                      <div className="flex space-x-4 mt-2">
                        <span className="text-sm">Bugs Found: {report.bugsFound || 0}</span>
                        {report.successRate !== undefined && (
                          <span className="text-sm">Success Rate: {report.successRate}%</span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedReport(report);
                        setShowReportDialog(true);
                      }}
                    >
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="manual" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Manual AI Testing Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Test Type</label>
                <Select value={customTestType} onValueChange={setCustomTestType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a test type" />
                  </SelectTrigger>
                  <SelectContent>
                    {predefinedTests.map((test) => (
                      <SelectItem key={test.value} value={test.value}>
                        {test.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Custom Instructions</label>
                <Textarea
                  value={customTestInstructions}
                  onChange={(e) => setCustomTestInstructions(e.target.value)}
                  placeholder="Enter specific testing instructions or use the predefined template"
                  rows={4}
                />
              </div>

              <Button 
                onClick={runManualTest}
                disabled={isManualTestRunning || !customTestType}
                className="w-full"
              >
                {isManualTestRunning ? (
                  <>
                    <StopCircle className="mr-2 h-4 w-4 animate-spin" />
                    Running Test...
                  </>
                ) : (
                  <>
                    <PlayCircle className="mr-2 h-4 w-4" />
                    Run Manual Test
                  </>
                )}
              </Button>

              {lastTestResults && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-2">Last Test Results</h4>
                  <pre className="text-sm overflow-auto max-h-64">
                    {JSON.stringify(lastTestResults, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Note to Bug</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedBug && (
              <div className="p-3 bg-gray-50 rounded">
                <p className="text-sm font-medium">{selectedBug.bug.description}</p>
              </div>
            )}
            <Textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add your note here..."
              rows={4}
            />
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setNoteDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddNote}>
                Add Note
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Mark Fixed Dialog */}
      <Dialog open={fixDialogOpen} onOpenChange={setFixDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Bug as Fixed</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedBug && (
              <div className="p-3 bg-gray-50 rounded">
                <p className="text-sm font-medium">{selectedBug.bug.description}</p>
              </div>
            )}
            <Textarea
              value={fixNotes}
              onChange={(e) => setFixNotes(e.target.value)}
              placeholder="Describe how the bug was fixed..."
              rows={4}
            />
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setFixDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleMarkFixed}
                disabled={loadingStates[`mark-${selectedBug?.bug?.id}`]}
              >
                {loadingStates[`mark-${selectedBug?.bug?.id}`] ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Verifying & Generating Fix...
                  </>
                ) : (
                  'Verify & Mark Fixed'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}