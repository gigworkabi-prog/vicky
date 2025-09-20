import { useState, useEffect } from 'react';

interface NetworkInfo {
  isOnline: boolean;
  connectionType?: string;
  downlink?: number;
  effectiveType?: string;
}

export function useNetwork(): NetworkInfo {
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  });

  useEffect(() => {
    const updateNetworkInfo = () => {
      const newNetworkInfo: NetworkInfo = {
        isOnline: navigator.onLine,
      };

      // Add connection info if available (mainly on mobile)
      if ('connection' in navigator) {
        const connection = (navigator as any).connection;
        if (connection) {
          newNetworkInfo.connectionType = connection.type;
          newNetworkInfo.downlink = connection.downlink;
          newNetworkInfo.effectiveType = connection.effectiveType;
        }
      }

      setNetworkInfo(newNetworkInfo);
    };

    // Initial check
    updateNetworkInfo();

    // Listen for network changes
    const handleOnline = () => {
      console.log('Network: Back online');
      updateNetworkInfo();
      
      // Trigger any offline data sync here
      const offlineReports = localStorage.getItem('offline_reports');
      if (offlineReports) {
        console.log('Syncing offline reports...');
        // In a real app, this would sync the offline data
      }
    };

    const handleOffline = () => {
      console.log('Network: Gone offline');
      updateNetworkInfo();
    };

    const handleConnectionChange = () => {
      updateNetworkInfo();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Listen for connection changes on mobile
    if ('connection' in navigator) {
      (navigator as any).connection?.addEventListener('change', handleConnectionChange);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      
      if ('connection' in navigator) {
        (navigator as any).connection?.removeEventListener('change', handleConnectionChange);
      }
    };
  }, []);

  return networkInfo;
}
