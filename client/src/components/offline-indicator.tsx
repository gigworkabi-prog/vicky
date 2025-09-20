import { useNetwork } from "@/hooks/use-network";
import { Wifi, WifiOff, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflineIndicator() {
  const { isOnline } = useNetwork();

  if (isOnline) {
    return null;
  }

  return (
    <div 
      className="fixed top-0 left-0 right-0 bg-warning text-warning-foreground px-4 py-3 text-center font-medium z-50 shadow-lg"
      data-testid="offline-indicator"
    >
      <div className="max-w-6xl mx-auto flex items-center justify-center space-x-4">
        <div className="flex items-center space-x-2">
          <WifiOff className="h-4 w-4" />
          <span>No Internet Connection</span>
        </div>
        
        <div className="hidden sm:block w-px h-4 bg-warning-foreground/30"></div>
        
        <div className="flex items-center space-x-2">
          <span className="text-sm">Emergency Helpline:</span>
          <Button 
            variant="ghost" 
            size="sm"
            asChild
            className="hover:bg-warning-foreground/10 text-warning-foreground font-bold"
            data-testid="button-emergency-call"
          >
            <a href="tel:108">
              <Phone className="h-3 w-3 mr-1" />
              108
            </a>
          </Button>
        </div>
        
        <div className="hidden md:block text-sm opacity-90">
          Reports will sync when connection is restored
        </div>
      </div>
    </div>
  );
}
