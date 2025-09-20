import { useState, useEffect } from 'react';

interface LocationData {
  lat: number;
  lng: number;
  accuracy?: number;
}

interface LocationError {
  code: number;
  message: string;
}

export function useLocation() {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [error, setError] = useState<LocationError | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const getCurrentPosition = () => {
    setIsLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      setError({
        code: 0,
        message: 'Geolocation is not supported by this browser'
      });
      setIsLoading(false);
      // Fallback to Chennai coordinates
      setLocation({ lat: 13.0827, lng: 80.2707 });
      return;
    }

    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000 // 5 minutes cache
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
        setIsLoading(false);
        setError(null);
      },
      (error) => {
        console.error('Geolocation error:', error);
        
        let errorMessage = 'Unable to retrieve your location';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied by user';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information is unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
        }

        setError({
          code: error.code,
          message: errorMessage
        });
        
        // Use fallback location (Chennai) when GPS fails
        setLocation({ lat: 13.0827, lng: 80.2707 });
        setIsLoading(false);
      },
      options
    );
  };

  const watchPosition = () => {
    if (!navigator.geolocation) return;

    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 60000 // 1 minute cache for watching
    };

    return navigator.geolocation.watchPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
        setError(null);
      },
      (error) => {
        console.error('Geolocation watch error:', error);
        // Don't update error state for watch errors to avoid UI flicker
      },
      options
    );
  };

  useEffect(() => {
    getCurrentPosition();

    // Set up position watching for continuous updates
    const watchId = watchPosition();

    // Clean up watch on unmount
    return () => {
      if (watchId !== undefined) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  const refreshLocation = () => {
    getCurrentPosition();
  };

  return {
    location,
    error,
    isLoading,
    refreshLocation,
  };
}
