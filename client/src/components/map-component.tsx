import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { EmergencyReport } from '@shared/schema';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icons for different statuses
const createCustomIcon = (status: string, isOverdue: boolean) => {
  const color = isOverdue ? '#dc2626' : // red for overdue
               status === 'resolved' ? '#059669' : // green for resolved  
               status === 'in_progress' || status === 'assigned' ? '#d97706' : // orange for in progress
               '#dc2626'; // red for pending
  
  const pulseClass = isOverdue ? 'blink' : '';
  
  return L.divIcon({
    className: `custom-marker ${pulseClass}`,
    html: `<div style="
      background-color: ${color};
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      color: white;
      font-weight: bold;
    ">
      ${status === 'resolved' ? '✓' : 
        status === 'in_progress' || status === 'assigned' ? '⚠' : '!'}
    </div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
};

interface MapComponentProps {
  reports: EmergencyReport[];
  onMarkerClick?: (report: EmergencyReport) => void;
  center?: [number, number];
  zoom?: number;
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);

  return null;
}

export default function MapComponent({ 
  reports, 
  onMarkerClick, 
  center = [13.0827, 80.2707], // Chennai coordinates as default
  zoom = 11 
}: MapComponentProps) {
  const mapRef = useRef<L.Map | null>(null);

  const isOverdue = (report: EmergencyReport) => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    return new Date(report.createdAt!) < threeDaysAgo && 
           !['resolved'].includes(report.status!);
  };

  const getTimeAgo = (date: string) => {
    const now = new Date();
    const reportDate = new Date(date);
    const diffInHours = Math.floor((now.getTime() - reportDate.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} days ago`;
  };

  const getStatusText = (report: EmergencyReport) => {
    if (isOverdue(report)) return 'OVERDUE';
    
    switch (report.status) {
      case 'resolved': return 'RESOLVED';
      case 'in_progress': return 'IN PROGRESS';
      case 'assigned': return 'ASSIGNED';
      case 'pending': return 'PENDING';
      default: return 'UNKNOWN';
    }
  };

  // Calculate bounds to fit all markers
  const bounds = reports.length > 0 ? 
    L.latLngBounds(reports.map(r => [r.latitude!, r.longitude!])) : 
    null;

  useEffect(() => {
    if (mapRef.current && bounds) {
      mapRef.current.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [bounds]);

  return (
    <div className="h-full w-full relative" data-testid="map-component">
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        className="leaflet-container"
        ref={mapRef}
        data-testid="leaflet-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapUpdater center={center} />
        
        {reports.map((report) => {
          if (!report.latitude || !report.longitude) return null;
          
          const position: [number, number] = [report.latitude, report.longitude];
          const overdueStatus = isOverdue(report);
          
          return (
            <Marker
              key={report.id}
              position={position}
              icon={createCustomIcon(report.status!, overdueStatus)}
              eventHandlers={{
                click: () => {
                  if (onMarkerClick) {
                    onMarkerClick(report);
                  }
                },
              }}
              data-testid={`marker-${report.id}`}
            >
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-sm">{report.title}</h3>
                    <span className={`text-xs px-2 py-1 rounded font-medium ${
                      overdueStatus ? 'bg-red-100 text-red-800' :
                      report.status === 'resolved' ? 'bg-green-100 text-green-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {getStatusText(report)}
                    </span>
                  </div>
                  
                  <p className="text-xs text-gray-600 mb-2">{report.address}</p>
                  
                  <div className="text-xs space-y-1">
                    <div>
                      <strong>ID:</strong> {report.reportId}
                    </div>
                    <div>
                      <strong>Category:</strong> {report.category || 'General'}
                    </div>
                    <div>
                      <strong>Reported:</strong> {getTimeAgo(report.createdAt!)}
                    </div>
                    <div>
                      <strong>Coordinates:</strong> {report.latitude?.toFixed(4)}°N, {report.longitude?.toFixed(4)}°E
                    </div>
                  </div>
                  
                  {overdueStatus && (
                    <div className="mt-2 text-xs text-red-600 font-medium blink">
                      ⚠️ This report is overdue and has been escalated
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      
      {/* Loading overlay */}
      {reports.length === 0 && (
        <div className="absolute inset-0 bg-muted/50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading map data...</p>
          </div>
        </div>
      )}
      
      {/* Map legend */}
      <div className="absolute bottom-4 right-4 bg-card border border-border rounded-lg p-3 shadow-lg z-[1000]">
        <h4 className="text-xs font-semibold mb-2">Legend</h4>
        <div className="space-y-1 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-destructive rounded-full border border-white"></div>
            <span>Active/Overdue</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-warning rounded-full border border-white"></div>
            <span>In Progress</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-success rounded-full border border-white"></div>
            <span>Resolved</span>
          </div>
        </div>
      </div>
    </div>
  );
}
