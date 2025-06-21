import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Bug, Activity, FileText } from 'lucide-react';

export default function TestingReportsSimple() {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      let token = localStorage.getItem('authToken');
      
      // Try to refresh token if needed
      if (!token) {
        const loginResponse = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'admin', password: 'admin123' })
        });
        
        if (loginResponse.ok) {
          const loginData = await loginResponse.json();
          if (loginData.token) {
            token = loginData.token;
            localStorage.setItem('authToken', token);
          }
        }
      }
      
      const response = await fetch('/admin/api/reports', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Fetched testing reports data:', data);
        setDashboardData(data);
        setError(null);
      } else if (response.status === 401 || response.status === 403) {
        // Try to refresh token and retry
        const loginResponse = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'admin', password: 'admin123' })
        });
        
        if (loginResponse.ok) {
          const loginData = await loginResponse.json();
          if (loginData.token) {
            localStorage.setItem('authToken', loginData.token);
            
            const retryResponse = await fetch('/admin/api/reports', {
              headers: {
                'Authorization': `Bearer ${loginData.token}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (retryResponse.ok) {
              const retryData = await retryResponse.json();
              setDashboardData(retryData);
              setError(null);
            } else {
              setError('Failed to fetch data after authentication');
            }
          } else {
            setError('Authentication failed');
          }
        } else {
          setError('Authentication failed');
        }
      } else {
        setError(`Failed to fetch data: ${response.status}`);
      }
    } catch (err) {
      console.error('Error fetching testing reports:', err);
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-bold mb-6">Testing Reports Dashboard</h1>
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map(i => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-bold mb-6">Testing Reports Dashboard</h1>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              <span>Error: {error}</span>
            </div>
            <Button onClick={fetchData} className="mt-4">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const overview = dashboardData?.overview || {};
  const reports = dashboardData?.recentReports || [];
  
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Testing Reports Dashboard</h1>
        <Button onClick={fetchData} variant="outline">
          Refresh Data
        </Button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Total Reports</p>
                <p className="text-2xl font-bold">{overview.totalReports || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Bug className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Total Bugs</p>
                <p className="text-2xl font-bold">{overview.totalBugs || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Critical Issues</p>
                <p className="text-2xl font-bold">{overview.severityCounts?.critical || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Activity className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Bugs/Report</p>
                <p className="text-2xl font-bold">{overview.averageBugsPerReport?.toFixed(1) || '0.0'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Reports */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Recent Testing Reports ({reports.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {reports.slice(0, 10).map((report: any, index: number) => (
              <div key={report.id || index} className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium">{report.testType || 'Unknown Test'}</h4>
                    <p className="text-sm text-gray-600">
                      {report.timestamp ? new Date(report.timestamp).toLocaleString() : 'Unknown time'}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Badge variant="outline">
                      {report.summary?.bugsFound || 0} bugs
                    </Badge>
                    <Badge className={
                      (report.summary?.successRate || 0) >= 80 ? 'bg-green-100 text-green-800' : 
                      (report.summary?.successRate || 0) >= 60 ? 'bg-yellow-100 text-yellow-800' : 
                      'bg-red-100 text-red-800'
                    }>
                      {report.summary?.successRate || 0}% success
                    </Badge>
                  </div>
                </div>
                
                {report.summary && (
                  <div className="text-sm text-gray-600">
                    <span>Tests: {report.summary.totalTests || 0}</span>
                    <span className="ml-4">Passed: {report.summary.passed || 0}</span>
                    <span className="ml-4">Failed: {report.summary.failed || 0}</span>
                    <span className="ml-4">Duration: {report.summary.duration || 0}ms</span>
                  </div>
                )}
              </div>
            ))}
            
            {reports.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No testing reports found
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Severity Breakdown */}
      {overview.severityCounts && (
        <Card>
          <CardHeader>
            <CardTitle>Bug Severity Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{overview.severityCounts.critical || 0}</div>
                <div className="text-sm text-gray-600">Critical</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{overview.severityCounts.high || 0}</div>
                <div className="text-sm text-gray-600">High</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{overview.severityCounts.medium || 0}</div>
                <div className="text-sm text-gray-600">Medium</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{overview.severityCounts.low || 0}</div>
                <div className="text-sm text-gray-600">Low</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Raw Data Debug */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Debug Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xs bg-gray-100 p-4 rounded overflow-auto max-h-60">
            <pre>{JSON.stringify(dashboardData, null, 2)}</pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}