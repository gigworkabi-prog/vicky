interface OfflineReport {
  id: string;
  title: string;
  description?: string;
  category?: string;
  latitude: number;
  longitude: number;
  address: string;
  photoData?: string; // base64 encoded image
  audioData?: string; // base64 encoded audio
  timestamp: string;
}

interface OfflineData {
  reports: OfflineReport[];
  userSession?: any;
  lastSync: string;
}

class OfflineStorage {
  private readonly STORAGE_KEY = 'disaster_management_offline';

  // Get all offline data
  getOfflineData(): OfflineData {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (!data) {
        return { reports: [], lastSync: new Date().toISOString() };
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading offline data:', error);
      return { reports: [], lastSync: new Date().toISOString() };
    }
  }

  // Save offline data
  private saveOfflineData(data: OfflineData): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving offline data:', error);
      // Handle quota exceeded error
      if (error instanceof DOMException && error.code === 22) {
        this.clearOldestReports();
        // Try again after clearing old data
        try {
          localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
        } catch (retryError) {
          console.error('Still failed to save after cleanup:', retryError);
        }
      }
    }
  }

  // Add a report to offline storage
  addOfflineReport(report: Omit<OfflineReport, 'id' | 'timestamp'>): OfflineReport {
    const data = this.getOfflineData();
    const newReport: OfflineReport = {
      ...report,
      id: `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
    };
    
    data.reports.push(newReport);
    data.lastSync = new Date().toISOString();
    this.saveOfflineData(data);
    
    return newReport;
  }

  // Get all offline reports
  getOfflineReports(): OfflineReport[] {
    return this.getOfflineData().reports;
  }

  // Remove a report from offline storage (after successful sync)
  removeOfflineReport(reportId: string): void {
    const data = this.getOfflineData();
    data.reports = data.reports.filter(r => r.id !== reportId);
    data.lastSync = new Date().toISOString();
    this.saveOfflineData(data);
  }

  // Clear all offline reports (after successful sync)
  clearOfflineReports(): void {
    const data = this.getOfflineData();
    data.reports = [];
    data.lastSync = new Date().toISOString();
    this.saveOfflineData(data);
  }

  // Get count of offline reports
  getOfflineReportCount(): number {
    return this.getOfflineData().reports.length;
  }

  // Clear oldest reports when storage is full
  private clearOldestReports(): void {
    const data = this.getOfflineData();
    // Keep only the 5 most recent reports
    data.reports = data.reports
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 5);
    this.saveOfflineData(data);
  }

  // Save user session for offline access
  saveUserSession(user: any): void {
    const data = this.getOfflineData();
    data.userSession = user;
    this.saveOfflineData(data);
  }

  // Get saved user session
  getUserSession(): any {
    return this.getOfflineData().userSession;
  }

  // Clear user session
  clearUserSession(): void {
    const data = this.getOfflineData();
    data.userSession = undefined;
    this.saveOfflineData(data);
  }

  // Convert file to base64 for offline storage
  async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to convert file to base64'));
        }
      };
      reader.onerror = error => reject(error);
    });
  }

  // Convert base64 back to file
  base64ToFile(base64: string, filename: string): File {
    const arr = base64.split(',');
    const mime = arr[0].match(/:(.*?);/)![1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    
    return new File([u8arr], filename, { type: mime });
  }

  // Get storage usage info
  getStorageInfo(): { used: number; available: number; percentage: number } {
    try {
      let used = 0;
      let available = 0;

      // Calculate used storage
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          used += localStorage[key].length;
        }
      }

      // Estimate available storage (typical quota is 5-10MB)
      const estimatedQuota = 5 * 1024 * 1024; // 5MB
      available = estimatedQuota - used;
      const percentage = (used / estimatedQuota) * 100;

      return {
        used,
        available: Math.max(0, available),
        percentage: Math.min(100, percentage)
      };
    } catch (error) {
      console.error('Error calculating storage info:', error);
      return { used: 0, available: 0, percentage: 0 };
    }
  }

  // Check if we have enough storage for a new item
  canStoreNewItem(estimatedSize: number): boolean {
    const storageInfo = this.getStorageInfo();
    return storageInfo.available > estimatedSize;
  }

  // Clear all offline data
  clearAllOfflineData(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('Error clearing offline data:', error);
    }
  }
}

// Create singleton instance
export const offlineStorage = new OfflineStorage();

// Export helpful utilities
export const isStorageSupported = (): boolean => {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
};

export const getStorageQuotaInfo = async (): Promise<{ usage: number; quota: number } | null> => {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    try {
      const estimate = await navigator.storage.estimate();
      return {
        usage: estimate.usage || 0,
        quota: estimate.quota || 0
      };
    } catch (error) {
      console.error('Error getting storage quota:', error);
      return null;
    }
  }
  return null;
};
