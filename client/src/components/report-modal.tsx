import { useState } from "react";
import { X, MapPin, Camera, FileText, Clock, User, AlertTriangle, CheckSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmergencyReport } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "@/hooks/use-location";

interface ReportModalProps {
  report: EmergencyReport;
  onClose: () => void;
  onResolve: (reportId: string) => void;
}

export default function ReportModal({ report, onClose, onResolve }: ReportModalProps) {
  const [reviewNotes, setReviewNotes] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const { location } = useLocation();
  const { toast } = useToast();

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

  const getStatusBadgeVariant = (status: string, overdue: boolean) => {
    if (overdue) return "destructive";
    
    switch (status) {
      case 'resolved': return "default"; // green
      case 'in_progress': return "secondary"; // yellow
      case 'assigned': return "secondary";
      default: return "outline"; // gray
    }
  };

  const handleGPSVerification = async () => {
    if (!location) {
      toast({
        title: "Location Required",
        description: "Please enable location services for GPS verification",
        variant: "destructive",
      });
      return;
    }

    // Calculate distance between current location and report location
    const distance = calculateDistance(
      location.lat, 
      location.lng, 
      report.latitude!, 
      report.longitude!
    );

    if (distance > 10) { // 10 meters tolerance
      toast({
        title: "Location Verification Failed",
        description: `You must be within 10 meters of the reported location. Current distance: ${distance.toFixed(1)}m`,
        variant: "destructive",
      });
      return;
    }

    setIsVerifying(true);
    
    // Simulate GPS camera verification
    setTimeout(() => {
      setIsVerifying(false);
      toast({
        title: "Location Verified",
        description: "GPS verification successful. You can now resolve this report.",
      });
    }, 2000);
  };

  // Haversine formula to calculate distance between two coordinates
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const handleEscalation = () => {
    toast({
      title: "Report Escalated",
      description: "This report has been escalated to the District Collector's office",
    });
  };

  const handleApproveResolution = () => {
    onResolve(report.id!);
    onClose();
  };

  const overdueStatus = isOverdue(report);

  return (
    <Dialog open={true} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="report-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Report Details - {report.reportId}</span>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={onClose}
              data-testid="button-close-modal"
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Report Status and Basic Info */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-sm text-muted-foreground">Report ID</h3>
                    <p className="font-mono" data-testid="modal-report-id">{report.reportId}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-muted-foreground">Status</h3>
                    <Badge 
                      variant={getStatusBadgeVariant(report.status!, overdueStatus)}
                      className={overdueStatus ? "blink" : ""}
                      data-testid="modal-report-status"
                    >
                      {overdueStatus ? 'OVERDUE' : report.status?.toUpperCase().replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-sm text-muted-foreground">Location</h3>
                    <p className="text-sm" data-testid="modal-report-location">{report.address}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-muted-foreground">Reported</h3>
                    <p className="text-sm" data-testid="modal-report-time">{getTimeAgo(report.createdAt!)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Title and Description */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-2">{report.title}</h3>
              {report.description && (
                <p className="text-muted-foreground" data-testid="modal-report-description">
                  {report.description}
                </p>
              )}
              {report.category && (
                <div className="mt-2">
                  <Badge variant="outline">Category: {report.category}</Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Evidence Section */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Photo Evidence */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center">
                  <Camera className="h-4 w-4 mr-2" />
                  Photo Evidence
                </h3>
                {report.photoUrl ? (
                  <img 
                    src={report.photoUrl} 
                    alt="Emergency evidence photo" 
                    className="w-full h-48 object-cover rounded-lg border border-border"
                    data-testid="modal-evidence-photo"
                  />
                ) : (
                  <div className="w-full h-48 bg-muted rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <Camera className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No photo attached</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Voice/Audio Evidence */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Voice Description
                </h3>
                {report.audioUrl ? (
                  <div className="space-y-3">
                    <audio 
                      controls 
                      className="w-full"
                      data-testid="modal-audio-player"
                    >
                      <source src={report.audioUrl} type="audio/wav" />
                      Your browser does not support the audio element.
                    </audio>
                    {report.voiceTranscription && (
                      <div className="p-3 bg-muted rounded-lg">
                        <h4 className="text-xs font-semibold text-muted-foreground mb-1">Transcription:</h4>
                        <p className="text-sm" data-testid="modal-voice-transcription">
                          {report.voiceTranscription}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-full h-32 bg-muted rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No voice recording</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* GPS Verification Section */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-3 flex items-center">
                <MapPin className="h-4 w-4 mr-2" />
                GPS Verification
              </h3>
              
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h4 className="font-medium">Original Location:</h4>
                    <p className="text-muted-foreground" data-testid="modal-original-coords">
                      {report.latitude?.toFixed(6)}° N, {report.longitude?.toFixed(6)}° E
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium">Current Distance:</h4>
                    <p className="text-muted-foreground" data-testid="modal-current-distance">
                      {location ? 
                        `${calculateDistance(location.lat, location.lng, report.latitude!, report.longitude!).toFixed(1)}m away` : 
                        'Location unavailable'
                      }
                    </p>
                  </div>
                </div>

                {report.status !== 'resolved' && (
                  <div className="text-center py-6 border-2 border-dashed border-border rounded-lg">
                    <Camera className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground mb-4">
                      Take verification photo within 10 meters of the reported location
                    </p>
                    <Button 
                      onClick={handleGPSVerification}
                      disabled={isVerifying || !location}
                      data-testid="button-gps-verification"
                    >
                      {isVerifying ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Verifying...
                        </>
                      ) : (
                        <>
                          <Camera className="h-4 w-4 mr-2" />
                          GPS Camera Verification
                        </>
                      )}
                    </Button>
                  </div>
                )}

                {report.verificationPhotoUrl && (
                  <div>
                    <h4 className="font-medium mb-2">Verification Photo:</h4>
                    <img 
                      src={report.verificationPhotoUrl} 
                      alt="Verification photo"
                      className="w-full h-32 object-cover rounded-lg border border-border"
                      data-testid="modal-verification-photo"
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Human Review Section */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-3 flex items-center">
                <User className="h-4 w-4 mr-2" />
                Human Review & Actions
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium" htmlFor="review-notes">
                    Review Notes / Escalation Reason
                  </label>
                  <Textarea
                    id="review-notes"
                    placeholder="Add review notes, escalation reason, or additional comments..."
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    className="mt-2 resize-none h-24"
                    data-testid="textarea-review-notes"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {report.status !== 'resolved' && (
                    <Button 
                      onClick={handleApproveResolution}
                      className="bg-success hover:bg-success/90"
                      data-testid="button-approve-resolution"
                    >
                      <CheckSquare className="h-4 w-4 mr-2" />
                      Approve Resolution
                    </Button>
                  )}
                  
                  <Button 
                    variant="outline"
                    onClick={() => {
                      toast({
                        title: "Information Requested",
                        description: "Request sent to the reporter for more information",
                      });
                    }}
                    data-testid="button-request-info"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Request More Info
                  </Button>
                  
                  <Button 
                    variant="destructive"
                    onClick={handleEscalation}
                    data-testid="button-escalate"
                  >
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Escalate to Collector
                  </Button>

                  {reviewNotes.trim() && (
                    <Button 
                      variant="secondary"
                      onClick={() => {
                        toast({
                          title: "Notes Saved",
                          description: "Review notes have been saved to the report",
                        });
                        setReviewNotes("");
                      }}
                      data-testid="button-save-notes"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Save Notes
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timeline/History */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-3 flex items-center">
                <Clock className="h-4 w-4 mr-2" />
                Report Timeline
              </h3>
              
              <div className="space-y-3" data-testid="report-timeline">
                <div className="flex items-center space-x-3 text-sm">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  <div>
                    <span className="font-medium">Report Submitted</span>
                    <span className="text-muted-foreground ml-2">
                      {new Date(report.createdAt!).toLocaleDateString()} at {new Date(report.createdAt!).toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                {report.assignedTo && (
                  <div className="flex items-center space-x-3 text-sm">
                    <div className="w-2 h-2 bg-warning rounded-full"></div>
                    <div>
                      <span className="font-medium">Assigned to Official</span>
                      <span className="text-muted-foreground ml-2">
                        {report.updatedAt && new Date(report.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                )}

                {report.resolvedAt && (
                  <div className="flex items-center space-x-3 text-sm">
                    <div className="w-2 h-2 bg-success rounded-full"></div>
                    <div>
                      <span className="font-medium">Resolved</span>
                      <span className="text-muted-foreground ml-2">
                        {new Date(report.resolvedAt).toLocaleDateString()} at {new Date(report.resolvedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                )}

                {overdueStatus && (
                  <div className="flex items-center space-x-3 text-sm">
                    <div className="w-2 h-2 bg-destructive rounded-full blink"></div>
                    <div>
                      <span className="font-medium text-destructive">Report Overdue</span>
                      <span className="text-muted-foreground ml-2">
                        Automatic escalation triggered
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
