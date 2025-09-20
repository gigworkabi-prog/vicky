import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, IdCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function OfficialLogin() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    name: "",
    officialId: "",
    email: "",
    gender: "",
    dateOfBirth: "",
    state: "Tamil Nadu",
    district: "Chennai",
    city: "",
    phone: "",
  });
  const [otp, setOtp] = useState("");
  const [showOtp, setShowOtp] = useState(false);
  const { toast } = useToast();

  const sendOtpMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/send-otp", { phone: formData.phone });
      return response.json();
    },
    onSuccess: () => {
      setShowOtp(true);
      toast({
        title: "OTP Sent",
        description: "Please check your phone for the verification code.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async ({ phone, otp }: { phone: string; otp: string }) => {
      const response = await apiRequest("POST", "/api/auth/verify-otp", {
        phone,
        otp,
        userData: {
          userType: 'official',
          name: formData.name,
          email: formData.email,
          officialId: formData.officialId,
          gender: formData.gender,
          dateOfBirth: formData.dateOfBirth,
          state: formData.state,
          district: formData.district,
          city: formData.city,
          department: "Public Works Department", // Default department
        }
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Registration and login successful!",
      });
      setLocation("/official-dashboard");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendOtp = () => {
    // Validate required fields
    const requiredFields = ['name', 'officialId', 'email', 'gender', 'dateOfBirth', 'city', 'phone'];
    const missingFields = requiredFields.filter(field => !formData[field as keyof typeof formData]);
    
    if (missingFields.length > 0) {
      toast({
        title: "Required Fields Missing",
        description: "Please fill all required fields",
        variant: "destructive",
      });
      return;
    }

    if (formData.phone.length !== 10) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid 10-digit phone number",
        variant: "destructive",
      });
      return;
    }
    
    sendOtpMutation.mutate();
  };

  const handleVerifyOtp = () => {
    if (otp !== "123456") {
      toast({
        title: "Invalid OTP",
        description: "Please enter 123456 for demo",
        variant: "destructive",
      });
      return;
    }
    verifyOtpMutation.mutate({ phone: formData.phone, otp });
  };

  const updateFormData = (key: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-secondary text-secondary-foreground p-4 shadow-lg">
        <div className="max-w-md mx-auto flex items-center">
          <Button 
            variant="ghost" 
            size="icon" 
            className="mr-4 hover:bg-secondary-foreground/10" 
            asChild
          >
            <Link href="/" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-lg font-bold">Official Login</h1>
        </div>
      </header>

      <main className="p-4">
        <div className="max-w-md mx-auto mt-8">
          <Card className="shadow-sm">
            <CardContent className="p-6">
              <div className="text-center mb-6">
                <div className="bg-secondary/10 rounded-full p-4 w-16 h-16 flex items-center justify-center mx-auto mb-3">
                  <IdCard className="h-8 w-8 text-secondary" />
                </div>
                <h2 className="text-xl font-semibold mb-2">Official Registration</h2>
                <p className="text-sm text-muted-foreground">Secure login for government officials</p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      placeholder="Full Name"
                      value={formData.name}
                      onChange={(e) => updateFormData('name', e.target.value)}
                      data-testid="input-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="officialId">Official ID *</Label>
                    <Input
                      id="officialId"
                      placeholder="ID Number"
                      value={formData.officialId}
                      onChange={(e) => updateFormData('officialId', e.target.value)}
                      data-testid="input-official-id"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="official@gov.in"
                    value={formData.email}
                    onChange={(e) => updateFormData('email', e.target.value)}
                    data-testid="input-email"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="gender">Gender *</Label>
                    <Select value={formData.gender} onValueChange={(value) => updateFormData('gender', value)}>
                      <SelectTrigger data-testid="select-gender">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => updateFormData('dateOfBirth', e.target.value)}
                      data-testid="input-date-of-birth"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Select value={formData.state} onValueChange={(value) => updateFormData('state', value)}>
                      <SelectTrigger className="text-sm" data-testid="select-state">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Tamil Nadu">Tamil Nadu</SelectItem>
                        <SelectItem value="Karnataka">Karnataka</SelectItem>
                        <SelectItem value="Kerala">Kerala</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="district">District</Label>
                    <Select value={formData.district} onValueChange={(value) => updateFormData('district', value)}>
                      <SelectTrigger className="text-sm" data-testid="select-district">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Chennai">Chennai</SelectItem>
                        <SelectItem value="Coimbatore">Coimbatore</SelectItem>
                        <SelectItem value="Madurai">Madurai</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      placeholder="City"
                      className="text-sm"
                      value={formData.city}
                      onChange={(e) => updateFormData('city', e.target.value)}
                      data-testid="input-city"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="phone">Phone Number *</Label>
                  <div className="flex">
                    <span className="bg-muted border border-r-0 border-border px-3 py-2 rounded-l-md text-sm">+91</span>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="9876543210"
                      value={formData.phone}
                      onChange={(e) => updateFormData('phone', e.target.value)}
                      className="rounded-l-none"
                      maxLength={10}
                      data-testid="input-phone"
                    />
                  </div>
                </div>

                <Button 
                  onClick={handleSendOtp}
                  className="w-full"
                  variant="secondary"
                  disabled={sendOtpMutation.isPending}
                  data-testid="button-send-otp"
                >
                  {sendOtpMutation.isPending ? "Sending..." : "Send OTP"}
                </Button>

                {showOtp && (
                  <div className="space-y-4 pt-4 border-t border-border">
                    <div>
                      <Label htmlFor="otp">Enter OTP</Label>
                      <Input
                        id="otp"
                        type="text"
                        placeholder="123456"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        className="text-center text-lg tracking-widest"
                        maxLength={6}
                        data-testid="input-otp"
                      />
                      <p className="text-xs text-muted-foreground mt-1">Demo OTP: 123456</p>
                    </div>

                    <Button 
                      onClick={handleVerifyOtp}
                      className="w-full bg-success hover:bg-success/90"
                      disabled={verifyOtpMutation.isPending}
                      data-testid="button-verify-otp"
                    >
                      {verifyOtpMutation.isPending ? "Verifying..." : "Verify & Login"}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
