import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function PublicLogin() {
  const [, setLocation] = useLocation();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [showOtp, setShowOtp] = useState(false);
  const { toast } = useToast();

  const sendOtpMutation = useMutation({
    mutationFn: async (phone: string) => {
      const response = await apiRequest("POST", "/api/auth/send-otp", { phone });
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
        userData: { userType: 'public' }
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Login successful!",
      });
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

  const handleSendOtp = () => {
    if (phone.length !== 10) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid 10-digit phone number",
        variant: "destructive",
      });
      return;
    }
    sendOtpMutation.mutate(phone);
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
    verifyOtpMutation.mutate({ phone, otp });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground p-4 shadow-lg">
        <div className="max-w-md mx-auto flex items-center">
          <Button 
            variant="ghost" 
            size="icon" 
            className="mr-4 hover:bg-primary-foreground/10" 
            asChild
          >
            <Link href="/" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-lg font-bold">Public User Login</h1>
        </div>
      </header>

      <main className="p-4">
        <div className="max-w-md mx-auto mt-8">
          <Card className="shadow-sm">
            <CardContent className="p-6">
              <div className="text-center mb-6">
                <div className="bg-primary/10 rounded-full p-4 w-16 h-16 flex items-center justify-center mx-auto mb-3">
                  <Smartphone className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-xl font-semibold mb-2">Phone Verification</h2>
                <p className="text-sm text-muted-foreground">Enter your phone number to receive OTP</p>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="flex mt-2">
                    <span className="bg-muted border border-r-0 border-border px-3 py-2 rounded-l-md text-sm">+91</span>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="rounded-l-none"
                      maxLength={10}
                      data-testid="input-phone"
                    />
                  </div>
                </div>

                <Button 
                  onClick={handleSendOtp} 
                  className="w-full"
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
                      {verifyOtpMutation.isPending ? "Verifying..." : "Verify OTP"}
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
