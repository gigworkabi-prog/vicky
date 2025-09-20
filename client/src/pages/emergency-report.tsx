import { useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, MapPin, Camera, Mic, Square, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLocation as useGeoLocation } from "@/hooks/use-location";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function EmergencyReport() {
  const [, setLocation] = useLocation();
  const { location } = useGeoLocation();
  const [capturedPhoto, setCapturedPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const submitReportMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/reports", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to submit report");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Emergency report submitted successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      setLocation("/public-dashboard");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePhotoCapture = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setCapturedPhoto(file);
      const url = URL.createObjectURL(file);
      setPhotoUrl(url);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks: BlobPart[] = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunks, { type: 'audio/wav' });
        setRecordedAudio(audioBlob);
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSubmit = async () => {
    if (!location) {
      toast({
        title: "Location Required",
        description: "Please wait for GPS location to be detected",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append('title', title || `${category || 'Emergency'} Report`);
    formData.append('description', description);
    formData.append('category', category);
    formData.append('latitude', location.lat.toString());
    formData.append('longitude', location.lng.toString());
    formData.append('address', `${location.lat.toFixed(4)}° N, ${location.lng.toFixed(4)}° E`);
    
    if (capturedPhoto) {
      formData.append('photo', capturedPhoto);
    }
    
    if (recordedAudio) {
      formData.append('audio', recordedAudio, 'voice-recording.wav');
    }

    submitReportMutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-destructive text-destructive-foreground p-4 shadow-lg">
        <div className="max-w-md mx-auto flex items-center">
          <Button 
            variant="ghost" 
            size="icon" 
            className="mr-4 hover:bg-destructive-foreground/10" 
            asChild
          >
            <Link href="/public-dashboard" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-lg font-bold">Emergency Report</h1>
        </div>
      </header>

      <main className="p-4">
        <div className="max-w-md mx-auto">
          {/* Current Location Display */}
          <Card className="mb-6 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <MapPin className="h-5 w-5 text-accent" />
                <div>
                  <h3 className="font-medium">Current Location</h3>
                  <p className="text-sm text-muted-foreground" data-testid="text-current-location">
                    {location 
                      ? `${location.lat.toFixed(4)}° N, ${location.lng.toFixed(4)}° E`
                      : "Getting GPS coordinates..."
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Report Form */}
          <div className="space-y-6">
            {/* Emergency Category */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center text-base">
                  Emergency Type
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={category} onValueChange={(value) => {
                  setCategory(value);
                  // Auto-set title based on category
                  const categoryTitles: Record<string, string> = {
                    road: "Road/Infrastructure Issue",
                    power: "Power/Utility Emergency",
                    water: "Water/Drainage Problem", 
                    tree: "Fallen Tree/Debris",
                    fire: "Fire Hazard",
                    other: "Other Emergency"
                  };
                  setTitle(categoryTitles[value] || "Emergency Report");
                }}>
                  <SelectTrigger data-testid="select-category">
                    <SelectValue placeholder="Select emergency type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="road">Road/Infrastructure</SelectItem>
                    <SelectItem value="power">Power/Utilities</SelectItem>
                    <SelectItem value="water">Water/Drainage</SelectItem>
                    <SelectItem value="tree">Fallen Tree/Debris</SelectItem>
                    <SelectItem value="fire">Fire Hazard</SelectItem>
                    <SelectItem value="other">Other Emergency</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Photo Capture */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center text-base">
                  <Camera className="h-4 w-4 mr-2" />
                  Capture Photo
                </CardTitle>
              </CardHeader>
              <CardContent>
                {photoUrl ? (
                  <div className="mb-4">
                    <img 
                      src={photoUrl} 
                      alt="Captured emergency photo" 
                      className="w-full h-48 object-cover rounded-lg border border-border"
                      data-testid="img-captured-photo"
                    />
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-2"
                      onClick={() => {
                        setCapturedPhoto(null);
                        setPhotoUrl("");
                      }}
                      data-testid="button-remove-photo"
                    >
                      Remove Photo
                    </Button>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="bg-muted border-2 border-dashed border-border rounded-lg p-8">
                      <Camera className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-muted-foreground mb-4">Take a photo of the emergency</p>
                      <Button onClick={handlePhotoCapture} data-testid="button-capture-photo">
                        Open Camera
                      </Button>
                    </div>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </CardContent>
            </Card>

            {/* Voice Recording */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center text-base">
                  <Mic className="h-4 w-4 mr-2" />
                  Voice Description
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="bg-muted rounded-lg p-6">
                    {isRecording ? (
                      <>
                        <Square className="h-12 w-12 text-destructive mx-auto mb-3" />
                        <p className="text-muted-foreground mb-4">Recording... Tap to stop</p>
                        <Button 
                          onClick={stopRecording}
                          variant="destructive"
                          data-testid="button-stop-recording"
                        >
                          <Square className="h-4 w-4 mr-2" />
                          Stop Recording
                        </Button>
                      </>
                    ) : (
                      <>
                        <Mic className={`h-12 w-12 mx-auto mb-3 ${recordedAudio ? 'text-success' : 'text-muted-foreground'}`} />
                        <p className="text-muted-foreground mb-4">
                          {recordedAudio ? 'Voice recorded successfully' : 'Tap to record voice message'}
                        </p>
                        <Button 
                          onClick={startRecording}
                          className={recordedAudio ? "bg-accent hover:bg-accent/90" : ""}
                          data-testid="button-start-recording"
                        >
                          <Mic className="h-4 w-4 mr-2" />
                          {recordedAudio ? 'Re-record' : 'Start Recording'}
                        </Button>
                      </>
                    )}
                  </div>
                  {audioUrl && (
                    <div className="mt-4">
                      <audio 
                        controls 
                        className="w-full" 
                        src={audioUrl}
                        data-testid="audio-playback"
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Submit Button */}
            <Button 
              onClick={handleSubmit}
              className="w-full emergency-btn text-destructive-foreground py-4 text-lg font-semibold"
              disabled={submitReportMutation.isPending}
              data-testid="button-submit-report"
            >
              <Send className="h-5 w-5 mr-2" />
              {submitReportMutation.isPending ? "Submitting..." : "Submit Emergency Report"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
