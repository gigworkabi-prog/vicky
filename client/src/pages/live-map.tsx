import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, RefreshCw, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { EmergencyReport } from "@shared/schema";
import MapComponent from "@/components/map-component";

export default function LiveMap() {
  const [selectedReport, setSelectedReport] = useState<EmergencyReport | null>(null);

  const { data: mapReportsData, refetch } = useQuery({
    queryKey: ["/api/map/reports"],
    select: (data: any) => data.reports as EmergencyReport[],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'text-success';
      case 'in_progress':
      case 'assigned':
        return 'text-warning';
      case 'pending':
      default:
        return 'text-destructive';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'RESOLVED';
      case 'in_progress':
        return 'IN PROGRESS';
      case 'assigned':
        return 'ASSIGNED';
      case 'pending':
      default:
        return 'ACTIVE';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'power':
        return '⚡';
      case 'tree':
        return '🌳';
      case 'road':
        return '🛣️';
      case 'water':
        return '💧';
      case 'fire':
        return '🔥';
      default:
        return '🚨';
    }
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

  const isOverdue = (report: EmergencyReport) => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    return new Date(report.createdAt!) < threeDaysAgo && 
           !['resolved'].includes(report.status!);
  };

  const activeReports = mapReportsData?.filter(r => r.status !== 'resolved').length || 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground p-4 shadow-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              size="icon" 
              className="mr-4 hover:bg-primary-foreground/10" 
              asChild
            >
              <Link href="/public-dashboard" data-testid="button-back">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <h1 className="text-lg font-bold">Live Emergency Map</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm">
              <span className="bg-primary-foreground/10 px-2 py-1 rounded" data-testid="text-active-count">
                <Circle className="inline h-3 w-3 text-destructive mr-1" />
                Active: <strong>{activeReports}</strong>
              </span>
            </div>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => refetch()}
              className="hover:bg-primary-foreground/10"
              data-testid="button-refresh-map"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="p-4">
        <div className="max-w-6xl mx-auto">
          {/* Map Container */}
          <Card className="shadow-sm overflow-hidden mb-6">
            <div className="h-96" data-testid="map-container">
              <MapComponent 
                reports={mapReportsData || []}
                onMarkerClick={setSelectedReport}
              />
            </div>
          </Card>

          {/* Emergency List */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mapReportsData && mapReportsData.length > 0 ? (
              mapReportsData.map((report) => {
                const overdueStatus = isOverdue(report);
                const statusColor = getStatusColor(report.status!);
                
                return (
                  <Card 
                    key={report.id} 
                    className={`shadow-sm hover:shadow-md transition-shadow cursor-pointer ${
                      overdueStatus ? 'border-destructive/20' : ''
                    } ${selectedReport?.id === report.id ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => setSelectedReport(report)}
                    data-testid={`report-card-${report.id}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <div className={`p-1 rounded ${
                            overdueStatus ? 'bg-destructive text-destructive-foreground' :
                            report.status === 'resolved' ? 'bg-success text-success-foreground' :
                            'bg-warning text-warning-foreground'
                          }`}>
                            <span className="text-sm">{getCategoryIcon(report.category || '')}</span>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded font-medium ${
                            overdueStatus ? 'bg-destructive/10 text-destructive blink' :
                            report.status === 'resolved' ? 'bg-success/10 text-success' :
                            'bg-warning/10 text-warning'
                          }`} data-testid={`status-badge-${report.id}`}>
                            {overdueStatus ? 'URGENT' : getStatusLabel(report.status!)}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground" data-testid={`time-${report.id}`}>
                          {getTimeAgo(report.createdAt!)}
                        </span>
                      </div>
                      
                      <h4 className="font-semibold mb-2" data-testid={`title-${report.id}`}>
                        {report.title}
                      </h4>
                      <p className="text-sm text-muted-foreground mb-3" data-testid={`address-${report.id}`}>
                        {report.address}
                      </p>
                      
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground" data-testid={`report-id-${report.id}`}>
                          ID: {report.reportId}
                        </span>
                        <span className={`font-medium ${
                          overdueStatus ? 'text-destructive blink' : statusColor
                        }`} data-testid={`status-text-${report.id}`}>
                          {overdueStatus ? 'Overdue' : 
                           report.status === 'resolved' ? 'Completed' :
                           report.status === 'in_progress' ? 'In Progress' :
                           report.status === 'assigned' ? 'Assigned' : 'Pending'}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <div className="col-span-full text-center py-8 text-muted-foreground">
                <Circle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No emergency reports found</p>
                <p className="text-sm">The map will show reports as they are submitted</p>
              </div>
            )}
          </div>

          {/* Selected Report Details */}
          {selectedReport && (
            <Card className="mt-6 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Report Details</span>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setSelectedReport(null)}
                    data-testid="button-close-details"
                  >
                    Close
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4" data-testid="report-details">
                  <div>
                    <h4 className="font-medium mb-1">Report ID</h4>
                    <p className="text-muted-foreground">{selectedReport.reportId}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">Status</h4>
                    <span className={`inline-flex px-2 py-1 rounded text-sm font-medium ${
                      isOverdue(selectedReport) ? 'bg-destructive/10 text-destructive' :
                      selectedReport.status === 'resolved' ? 'bg-success/10 text-success' :
                      'bg-warning/10 text-warning'
                    }`}>
                      {isOverdue(selectedReport) ? 'OVERDUE' : getStatusLabel(selectedReport.status!)}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">Location</h4>
                    <p className="text-muted-foreground">{selectedReport.address}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">Reported</h4>
                    <p className="text-muted-foreground">{getTimeAgo(selectedReport.createdAt!)}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">Coordinates</h4>
                    <p className="text-muted-foreground">
                      {selectedReport.latitude?.toFixed(4)}° N, {selectedReport.longitude?.toFixed(4)}° E
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">Category</h4>
                    <p className="text-muted-foreground">
                      {getCategoryIcon(selectedReport.category || '')} {selectedReport.category || 'General'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
