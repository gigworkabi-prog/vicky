import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// GPS and location utilities
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Format coordinates for display
export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
}

// Get human readable time difference
export function getTimeAgo(date: string | Date): string {
  const now = new Date();
  const reportDate = new Date(date);
  const diffInMilliseconds = now.getTime() - reportDate.getTime();
  const diffInSeconds = Math.floor(diffInMilliseconds / 1000);
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);
  
  if (diffInSeconds < 60) return "Just now";
  if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
  if (diffInDays < 30) return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  
  // For dates older than 30 days, show formatted date
  return reportDate.toLocaleDateString();
}

// Check if a report is overdue (3+ days old and not resolved)
export function isReportOverdue(createdAt: string | Date, status: string): boolean {
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  return new Date(createdAt) < threeDaysAgo && !['resolved'].includes(status);
}

// Emergency category utilities
export function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    power: '⚡',
    tree: '🌳',
    road: '🛣️',
    water: '💧',
    fire: '🔥',
    other: '🚨'
  };
  return icons[category] || '🚨';
}

export function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    power: 'text-yellow-600',
    tree: 'text-green-600', 
    road: 'text-gray-600',
    water: 'text-blue-600',
    fire: 'text-red-600',
    other: 'text-purple-600'
  };
  return colors[category] || 'text-gray-600';
}

// Status utilities
export function getStatusColor(status: string, isOverdue: boolean = false): string {
  if (isOverdue) return 'text-destructive';
  
  switch (status) {
    case 'resolved':
      return 'text-success';
    case 'in_progress':
    case 'assigned':
      return 'text-warning';
    case 'pending':
      return 'text-muted-foreground';
    default:
      return 'text-muted-foreground';
  }
}

export function getStatusBadgeVariant(status: string, isOverdue: boolean = false): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (isOverdue) return 'destructive';
  
  switch (status) {
    case 'resolved':
      return 'default'; // green
    case 'in_progress':
    case 'assigned':
      return 'secondary'; // yellow
    case 'pending':
      return 'outline'; // gray
    default:
      return 'outline';
  }
}

// File utilities
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Form validation utilities
export function validatePhoneNumber(phone: string): boolean {
  const phoneRegex = /^[6-9]\d{9}$/; // Indian phone number format
  return phoneRegex.test(phone);
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Emergency priority utilities
export function getPriorityLevel(category: string, timeElapsed: number): 'low' | 'normal' | 'high' | 'urgent' {
  const hoursElapsed = timeElapsed / (1000 * 60 * 60);
  
  // Fire and power emergencies are always high priority
  if (['fire', 'power'].includes(category)) {
    return hoursElapsed > 2 ? 'urgent' : 'high';
  }
  
  // Water and road issues scale with time
  if (['water', 'road'].includes(category)) {
    if (hoursElapsed > 24) return 'urgent';
    if (hoursElapsed > 8) return 'high';
    return 'normal';
  }
  
  // Tree and other issues
  if (hoursElapsed > 48) return 'high';
  if (hoursElapsed > 12) return 'normal';
  return 'low';
}

// Notification utilities
export function shouldEscalate(createdAt: string | Date, lastEscalation?: string | Date): boolean {
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  
  const created = new Date(createdAt);
  const lastEscalated = lastEscalation ? new Date(lastEscalation) : null;
  
  // Escalate if report is older than 3 days
  if (created < threeDaysAgo) {
    // And hasn't been escalated in the last 24 hours
    if (!lastEscalated) return true;
    
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    return lastEscalated < oneDayAgo;
  }
  
  return false;
}

// Color contrast utilities for accessibility
export function getContrastColor(backgroundColor: string): string {
  // Simple contrast calculation - in production use a proper library
  const colors: Record<string, string> = {
    'bg-destructive': 'text-destructive-foreground',
    'bg-success': 'text-success-foreground',
    'bg-warning': 'text-warning-foreground',
    'bg-primary': 'text-primary-foreground',
    'bg-secondary': 'text-secondary-foreground',
  };
  
  return colors[backgroundColor] || 'text-foreground';
}

// Device detection utilities
export function isMobileDevice(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export function hasCamera(): boolean {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

export function hasGeolocation(): boolean {
  return 'geolocation' in navigator;
}

// Emergency contact utilities
export function formatEmergencyNumber(number: string): string {
  // Format emergency numbers for display
  const emergencyNumbers: Record<string, string> = {
    '108': '108 (Ambulance)',
    '101': '101 (Fire)',
    '100': '100 (Police)',
    '102': '102 (Disaster Management)',
  };
  
  return emergencyNumbers[number] || number;
}

// Debounce utility for search/input
export function debounce<T extends (...args: any[]) => void>(
  func: T, 
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Throttle utility for scroll/resize events  
export function throttle<T extends (...args: any[]) => void>(
  func: T, 
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}
