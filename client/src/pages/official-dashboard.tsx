import { useState, useEffect } from "react";
import { ShieldQuestion, LogOut, Clock, Cog, CheckCircle, AlertTriangle, Map, RefreshCw, Eye, CheckSquare, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { EmergencyReport, User } from "@shared/schema";
import ReportModal from "@/components/report-modal";

export default function OfficialDashboard() {
  const [selectedReport, setSelectedReport] = useState<EmergencyReport | null>(null);
  const { toast } = useToast();

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
    select: (data: any) => data.user as User,
  });

  const { data: reportsData, refetch: refetchReports } = useQuery({
    queryKey: ["/api/reports"],
    select: (data: any) => data.reports as EmergencyReport[],
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/logout", {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.clear();
      window.location.href = "/";
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ reportId, status }: { reportId: string; status: string }) => {
      const response = await apiRequest("PATCH", `/api/reports/${reportId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Report status updated successfully",
      });
      refetchReports();
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
    },
  });

  // Calculate stats
  const stats = reportsData ? {
    pending: reportsData.filter(r => r.status === 'pending').length,
    inProgress: reportsData.filter(r => r.status === 'in_progress' || r.status === 'assigned').length,
    resolved: reportsData.filter(r => r.status === 'resolved' && 
      new Date(r.resolvedAt || 0).toDateString() === new Date().toDateString()).length,
    overdue: reportsData.filter(r => {
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
      return new Date(r.createdAt!) < threeDaysAgo && !['resolved'].includes(r.status!);
    }).length,
  } : { pending: 0, inProgress: 0, resolved: 0, overdue: 0 };

  const getTimeAgo = (date: string) => {
    const now = new Date();
    const reportDate = new Date(date);
    const diffInHours = Math.floor((now.getTime() - reportDate.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} days ago`;
  };

  const isOverdue = (report: EmergencyReport) => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    return new Date(report.createdAt!) < threeDaysAgo && 
           !['resolved'].includes(report.status!);
  };

  const handleResolveReport = (reportId: string) => {
    updateStatusMutation.mutate({ reportId, status: 'resolved' });
  };

  const handleAssignTeam = (reportId: string) => {
    updateStatusMutation.mutate({ reportId, status: 'assigned' });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-secondary text-secondary-foreground p-4 shadow-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <ShieldQuestion className="h-6 w-6" />
            <div>
              <h1 className="text-lg font-bold">Official Dashboard</h1>
              <p className="text-xs opacity-90" data-testid="text-department">
                {userData?.department || "Public Works Department"}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-xs">
              <span className="bg-secondary-foreground/10 px-2 py-1 rounded" data-testid="text-pending-count">
                Pending: <strong>{stats.pending}</strong>
              </span>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => logoutMutation.mutate()}
              className="hover:bg-secondary-foreground/10"
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="p-4">
        <div className="max-w-6xl mx-auto">
          {/* Stats Grid */}
          <div className="grid md:grid-cols-4 gap-4 mb-6">
            <Card className="shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-destructive" data-testid="stat-pending">{stats.pending}</h3>
                    <p className="text-sm text-muted-foreground">Pending Reports</p>
                  </div>
                  <Clock className="h-8 w-8 text-destructive" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-warning" data-testid="stat-in-progress">{stats.inProgress}</h3>
                    <p className="text-sm text-muted-foreground">In Progress</p>
                  </div>
                  <Cog className="h-8 w-8 text-warning" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-success" data-testid="stat-resolved">{stats.resolved}</h3>
                    <p className="text-sm text-muted-foreground">Resolved Today</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-success" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className={`text-2xl font-bold text-accent ${stats.overdue > 0 ? 'blink' : ''}`} data-testid="stat-overdue">{stats.overdue}</h3>
                    <p className="text-sm text-muted-foreground">Overdue</p>
                  </div>
                  <AlertTriangle className={`h-8 w-8 text-accent ${stats.overdue > 0 ? 'blink' : ''}`} />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Pending Reports List */}
          <Card className="shadow-sm">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle>Assigned Reports</CardTitle>
                <div className="flex space-x-2">
                  <Button 
                    size="sm" 
                    onClick={() => window.open('/live-map', '_blank')}
                    data-testid="button-map-view"
                  >
                    <Map className="h-4 w-4 mr-1" />
                    Map View
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => refetchReports()}
                    data-testid="button-refresh"
                  >
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="p-6">
              <div className="space-y-4" data-testid="list-reports">
                {reportsData && reportsData.length > 0 ? (
                  reportsData.map((report) => {
                    const overdueStatus = isOverdue(report);
                    
                    return (
                      <div 
                        key={report.id} 
                        className={`border rounded-lg p-4 ${
                          overdueStatus ? 'border-destructive/20 bg-destructive/5' : 'border-border'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                overdueStatus ? 'bg-destructive text-destructive-foreground blink' :
                                report.status === 'in_progress' ? 'bg-warning text-warning-foreground' :
                                report.status === 'assigned' ? 'bg-warning text-warning-foreground' :
                                report.status === 'resolved' ? 'bg-success text-success-foreground' :
                                'bg-primary text-primary-foreground'
                              }`} data-testid={`status-badge-${report.id}`}>
                                {overdueStatus ? 'OVERDUE' : 
                                 report.status?.toUpperCase().replace('_', ' ')}
                              </span>
                              <span className="text-xs text-muted-foreground" data-testid={`report-id-${report.id}`}>
                                {report.reportId}
                              </span>
                              <span className="text-xs text-muted-foreground" data-testid={`report-time-${report.id}`}>
                                {getTimeAgo(report.createdAt!)}
                              </span>
                            </div>
                            <h4 className="font-semibold mb-1" data-testid={`report-title-${report.id}`}>
                              {report.title}
                            </h4>
                            <p className="text-sm text-muted-foreground mb-2" data-testid={`report-address-${report.id}`}>
                              {report.address}
                            </p>
                            <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                              <span data-testid={`report-coordinates-${report.id}`}>
                                📍 {report.latitude?.toFixed(4)}° N, {report.longitude?.toFixed(4)}° E
                              </span>
                              <span data-testid={`report-user-${report.id}`}>
                                <Users className="inline h-3 w-3 mr-1" />
                                Reported by citizen
                              </span>
                            </div>
                          </div>
                          <div className="flex space-x-2 ml-4">
                            <Button 
                              size="sm" 
                              onClick={() => setSelectedReport(report)}
                              data-testid={`button-view-${report.id}`}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View Details
                            </Button>
                            {report.status !== 'resolved' && (
                              <>
                                {report.status === 'pending' ? (
                                  <Button 
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => handleAssignTeam(report.id!)}
                                    disabled={updateStatusMutation.isPending}
                                    data-testid={`button-assign-${report.id}`}
                                  >
                                    <Users className="h-4 w-4 mr-1" />
                                    Assign Team
                                  </Button>
                                ) : (
                                  <Button 
                                    size="sm"
                                    className="bg-success hover:bg-success/90"
                                    onClick={() => handleResolveReport(report.id!)}
                                    disabled={updateStatusMutation.isPending}
                                    data-testid={`button-resolve-${report.id}`}
                                  >
                                    <CheckSquare className="h-4 w-4 mr-1" />
                                    Mark Resolved
                                  </Button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No reports assigned</p>
                    <p className="text-sm">All caught up! Check back later for new reports.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Report Detail Modal */}
      {selectedReport && (
        <ReportModal 
          report={selectedReport} 
          onClose={() => setSelectedReport(null)}
          onResolve={handleResolveReport}
        />
      )}
    </div>
  );
}
