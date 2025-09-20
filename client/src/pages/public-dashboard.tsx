import { useState, useEffect } from "react";
import { Link } from "wouter";
import { UserCircle, MapPin, LogOut, AlertTriangle, Map, ClipboardList, Clock, CheckCircle, AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "@/hooks/use-location";
import { useToast } from "@/hooks/use-toast";
import { EmergencyReport, User } from "@shared/schema";

export default function PublicDashboard() {
  const [showEmergencyAlert, setShowEmergencyAlert] = useState(false);
  const { location } = useLocation();
  const { toast } = useToast();

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
    select: (data: any) => data.user as User,
  });

  const { data: reportsData } = useQuery({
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

  // Check for overdue reports
  useEffect(() => {
    if (reportsData) {
      const overdueReports = reportsData.filter(report => {
        const threeDaysAgo = new Date();
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
        return new Date(report.createdAt!) < threeDaysAgo && 
               !['resolved'].includes(report.status!);
      });
      
      if (overdueReports.length > 0) {
        setShowEmergencyAlert(true);
      }
    }
  }, [reportsData]);

  // Auto-escalation simulation
  useEffect(() => {
    const interval = setInterval(() => {
      if (reportsData) {
        const overdueReports = reportsData.filter(report => {
          const threeDaysAgo = new Date();
          threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
          return new Date(report.createdAt!) < threeDaysAgo && 
                 !['resolved', 'escalated'].includes(report.status!);
        });
        
        if (overdueReports.length > 0) {
          console.log("Auto-escalating overdue reports to District Collector...");
          // In real implementation, this would trigger an API call
        }
      }
    }, 30000); // Check every 30 seconds for demo

    return () => clearInterval(interval);
  }, [reportsData]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved':
        return <CheckCircle className="h-4 w-4 text-success" />;
      case 'pending':
      case 'assigned':
      case 'in_progress':
        return <Clock className="h-4 w-4 text-warning" />;
      default:
        return <AlertCircle className="h-4 w-4 text-destructive" />;
    }
  };

  const getStatusColor = (status: string, isOverdue: boolean = false) => {
    if (isOverdue) return "bg-destructive/10 text-destructive";
    
    switch (status) {
      case 'resolved':
        return "bg-success/10 text-success";
      case 'in_progress':
      case 'assigned':
        return "bg-warning/10 text-warning";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const isOverdue = (report: EmergencyReport) => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    return new Date(report.createdAt!) < threeDaysAgo && 
           !['resolved'].includes(report.status!);
  };

  const getTimeAgo = (date: string) => {
    const now = new Date();
    const reportDate = new Date(date);
    const diffInHours = Math.floor((now.getTime() - reportDate.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} days ago`;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground p-4 shadow-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <UserCircle className="h-6 w-6" />
            <div>
              <h1 className="text-lg font-bold">Public Dashboard</h1>
              <p className="text-xs opacity-90" data-testid="text-user-phone">
                {userData?.phone ? `+91 ${userData.phone}` : "Loading..."}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-xs opacity-90">
              <MapPin className="inline h-3 w-3 mr-1" />
              <span data-testid="text-location">
                {location 
                  ? `${location.lat.toFixed(4)}° N, ${location.lng.toFixed(4)}° E`
                  : "Getting location..."
                }
              </span>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => logoutMutation.mutate()}
              className="hover:bg-primary-foreground/10"
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="p-4">
        <div className="max-w-6xl mx-auto">
          {/* Emergency Alert */}
          {showEmergencyAlert && (
            <div className="bg-destructive text-destructive-foreground p-4 rounded-lg mb-6 blink" data-testid="alert-emergency">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-3" />
                  <div>
                    <h3 className="font-semibold">Unresolved Issues Detected</h3>
                    <p className="text-sm opacity-90">Some reports are overdue and have been escalated</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => setShowEmergencyAlert(false)}
                  className="hover:bg-destructive-foreground/10"
                  data-testid="button-close-alert"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Quick Actions Grid */}
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {/* Submit Emergency */}
            <Card className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="emergency-btn text-destructive-foreground p-6 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Submit Emergency</h3>
                <p className="text-sm text-muted-foreground mb-4">Report incidents with photo, voice, and location</p>
                <Button asChild className="w-full emergency-btn text-destructive-foreground" data-testid="button-submit-emergency">
                  <Link href="/emergency-report">
                    Report Now
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Live Map */}
            <Card className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="bg-primary text-primary-foreground p-6 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                  <Map className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Live Map</h3>
                <p className="text-sm text-muted-foreground mb-4">View all reported issues in your area</p>
                <Button asChild className="w-full" data-testid="button-live-map">
                  <Link href="/live-map">
                    View Map
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* My Reports */}
            <Card className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="bg-secondary text-secondary-foreground p-6 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                  <ClipboardList className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold mb-2">My Reports</h3>
                <p className="text-sm text-muted-foreground mb-4">Track status of your submissions</p>
                <Button asChild variant="secondary" className="w-full" data-testid="button-my-reports">
                  <Link href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }}>
                    View Reports
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card className="shadow-sm">
            <CardHeader className="border-b border-border">
              <CardTitle className="flex items-center">
                <Clock className="h-5 w-5 mr-2 text-muted-foreground" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4" data-testid="list-recent-activity">
                {reportsData && reportsData.length > 0 ? (
                  reportsData.slice(0, 5).map((report) => {
                    const overdueStatus = isOverdue(report);
                    
                    return (
                      <div key={report.id} className="flex items-center space-x-4 p-3 bg-muted/50 rounded-lg">
                        <div className={`p-2 rounded-full ${getStatusColor(report.status!, overdueStatus)}`}>
                          {getStatusIcon(report.status!)}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium" data-testid={`text-report-title-${report.id}`}>
                            {report.title} {report.status === 'resolved' ? '- Resolved' : ''}
                          </h4>
                          <p className="text-sm text-muted-foreground" data-testid={`text-report-address-${report.id}`}>
                            {report.address} • {getTimeAgo(report.createdAt!)}
                          </p>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded font-medium ${
                          overdueStatus ? 'bg-destructive/10 text-destructive blink' :
                          report.status === 'resolved' ? 'bg-success/10 text-success' :
                          report.status === 'in_progress' || report.status === 'assigned' ? 'bg-warning/10 text-warning' :
                          'bg-muted text-muted-foreground'
                        }`} data-testid={`status-${report.id}`}>
                          {overdueStatus ? 'Overdue' : 
                           report.status === 'resolved' ? 'Completed' :
                           report.status === 'in_progress' ? 'In Progress' :
                           report.status === 'assigned' ? 'Assigned' : 'Pending'}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No reports submitted yet</p>
                    <p className="text-sm">Submit your first emergency report to get started</p>
                  </div>
                )}
              </div>

              {reportsData && reportsData.length > 5 && (
                <div className="text-center mt-6">
                  <Button variant="ghost" className="text-primary hover:text-primary/80 font-medium">
                    View All Reports
                    <Clock className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
