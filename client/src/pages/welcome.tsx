import { Link } from "wouter";
import { Shield, Users, ShieldQuestion, Phone, Wifi, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNetwork } from "@/hooks/use-network";
import { useLocation } from "@/hooks/use-location";

export default function Welcome() {
  const { isOnline } = useNetwork();
  const { location, isLoading: locationLoading } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="bg-primary text-primary-foreground p-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Shield className="h-6 w-6" />
            <h1 className="text-lg md:text-xl font-bold">Disaster Management System</h1>
          </div>
          <div className="flex items-center space-x-2 text-sm">
            <div className="flex items-center">
              <Wifi className={`h-4 w-4 ${isOnline ? 'text-success' : 'text-destructive'}`} />
              <span className="ml-1 hidden md:inline">{isOnline ? 'Online' : 'Offline'}</span>
            </div>
            <div className="flex items-center">
              <MapPin className={`h-4 w-4 ${location ? 'text-accent' : 'text-muted-foreground'}`} />
              <span className="ml-1 hidden md:inline">
                {locationLoading ? 'Getting GPS...' : location ? 'GPS Ready' : 'GPS Off'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4">
        <div className="max-w-4xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-8 mt-8">
            <div className="mb-6">
              <div className="bg-primary/10 rounded-full p-6 w-24 h-24 flex items-center justify-center mx-auto mb-4">
                <Shield className="h-12 w-12 text-primary" />
              </div>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Emergency Response System</h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Report emergencies quickly and efficiently. Connect citizens with government officials for rapid disaster response and resolution.
            </p>
          </div>

          {/* Login Options */}
          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {/* Public User Option */}
            <Card className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="mb-4">
                  <div className="bg-primary/10 rounded-full p-4 w-16 h-16 flex items-center justify-center mx-auto mb-3">
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Public User</h3>
                  <p className="text-sm text-muted-foreground">Report emergencies and track resolution status</p>
                </div>
                <Button asChild className="w-full">
                  <Link href="/public-login" data-testid="button-public-login">
                    Continue as Public User
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Government Official Option */}
            <Card className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="mb-4">
                  <div className="bg-secondary/10 rounded-full p-4 w-16 h-16 flex items-center justify-center mx-auto mb-3">
                    <ShieldQuestion className="h-8 w-8 text-secondary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Government Official</h3>
                  <p className="text-sm text-muted-foreground">Manage and resolve reported emergencies</p>
                </div>
                <Button asChild variant="secondary" className="w-full">
                  <Link href="/official-login" data-testid="button-official-login">
                    Official Login
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Emergency Quick Access */}
          <div className="text-center mt-12">
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-6 max-w-md mx-auto">
              <div className="bg-destructive/10 rounded-full p-3 w-12 h-12 flex items-center justify-center mx-auto mb-3">
                <Phone className="h-6 w-6 text-destructive" />
              </div>
              <h4 className="font-semibold text-destructive mb-2">Emergency Situation?</h4>
              <p className="text-sm text-muted-foreground mb-4">For immediate life-threatening emergencies</p>
              <Button asChild variant="destructive" className="inline-flex items-center">
                <a href="tel:108" data-testid="link-emergency-call">
                  <Phone className="h-4 w-4 mr-2" />
                  Call 108
                </a>
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
