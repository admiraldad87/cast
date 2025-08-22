import React, { useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { MapPin, X, Save } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default markers in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface TripWaypoint {
  id: number;
  tripId: number;
  latitude: number;
  longitude: number;
  order: number;
  name?: string;
  description?: string;
  type: 'start' | 'waypoint' | 'fishing_spot' | 'end';
  timestamp?: string;
  elevation?: number;
}

interface TripMapProps {
  waypoints: TripWaypoint[];
  isEditMode: boolean;
  onAddWaypoint?: (lat: number, lng: number) => void;
  onUpdateWaypoint?: (waypoint: TripWaypoint) => void;
  onDeleteWaypoint?: (waypointId: number) => void;
}

interface AddWaypointModalProps {
  position: { lat: number; lng: number };
  onSave: (waypoint: Omit<TripWaypoint, 'id' | 'tripId' | 'order'>) => void;
  onCancel: () => void;
}

function AddWaypointModal({ position, onSave, onCancel }: AddWaypointModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<TripWaypoint['type']>('waypoint');

  const handleSave = () => {
    onSave({
      latitude: position.lat,
      longitude: position.lng,
      name: name || undefined,
      description: description || undefined,
      type,
    });
  };

  return (
    <div className="absolute top-4 left-4 bg-white rounded-lg shadow-lg p-4 z-[1000] min-w-[300px]">
      <h3 className="font-semibold mb-3">Add Waypoint</h3>
      
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium">Name (optional)</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Fishing Spot 1"
            className="mt-1"
          />
        </div>
        
        <div>
          <label className="text-sm font-medium">Description (optional)</label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Great bass fishing here"
            className="mt-1"
          />
        </div>
        
        <div>
          <label className="text-sm font-medium">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TripWaypoint['type'])}
            className="w-full mt-1 p-2 border rounded-md"
          >
            <option value="start">Start Point</option>
            <option value="waypoint">Waypoint</option>
            <option value="fishing_spot">Fishing Spot</option>
            <option value="end">End Point</option>
          </select>
        </div>
        
        <div className="text-xs text-muted-foreground">
          Coordinates: {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
        </div>
        
        <div className="flex gap-2">
          <Button onClick={handleSave} size="sm">
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button>
          <Button onClick={onCancel} variant="outline" size="sm">
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

function MapClickHandler({ 
  isEditMode, 
  onMapClick 
}: { 
  isEditMode: boolean; 
  onMapClick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click: (e) => {
      if (isEditMode) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function TripMap({ 
  waypoints, 
  isEditMode, 
  onAddWaypoint,
  onUpdateWaypoint,
  onDeleteWaypoint 
}: TripMapProps) {
  const [pendingWaypoint, setPendingWaypoint] = useState<{ lat: number; lng: number } | null>(null);

  // Default center (you might want to make this configurable)
  const defaultCenter: [number, number] = [39.8283, -98.5795]; // Center of US
  
  // Calculate map center from waypoints
  const mapCenter: [number, number] = waypoints.length > 0 
    ? [
        waypoints.reduce((sum, wp) => sum + wp.latitude, 0) / waypoints.length,
        waypoints.reduce((sum, wp) => sum + wp.longitude, 0) / waypoints.length
      ]
    : defaultCenter;

  const handleMapClick = useCallback((lat: number, lng: number) => {
    if (isEditMode) {
      setPendingWaypoint({ lat, lng });
    }
  }, [isEditMode]);

  const handleSaveWaypoint = useCallback((waypointData: Omit<TripWaypoint, 'id' | 'tripId' | 'order'>) => {
    if (onAddWaypoint && pendingWaypoint) {
      onAddWaypoint(pendingWaypoint.lat, pendingWaypoint.lng);
      setPendingWaypoint(null);
    }
  }, [onAddWaypoint, pendingWaypoint]);

  const handleCancelWaypoint = useCallback(() => {
    setPendingWaypoint(null);
  }, []);

  const getMarkerColor = (type: TripWaypoint['type']) => {
    switch (type) {
      case 'start': return 'green';
      case 'end': return 'red';
      case 'fishing_spot': return 'blue';
      default: return 'orange';
    }
  };

  return (
    <div className="relative w-full h-[400px] rounded-lg overflow-hidden border">
      <MapContainer
        center={mapCenter}
        zoom={waypoints.length > 0 ? 12 : 6}
        className="w-full h-full"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapClickHandler isEditMode={isEditMode} onMapClick={handleMapClick} />
        
        {waypoints.map((waypoint, index) => (
          <Marker
            key={waypoint.id}
            position={[waypoint.latitude, waypoint.longitude]}
          >
            <Popup>
              <div className="space-y-2">
                <div className="font-semibold">
                  {waypoint.name || `Waypoint ${index + 1}`}
                </div>
                {waypoint.description && (
                  <div className="text-sm text-gray-600">{waypoint.description}</div>
                )}
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {waypoint.type}
                  </Badge>
                  {isEditMode && onDeleteWaypoint && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => onDeleteWaypoint(waypoint.id)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  )}
                </div>
                <div className="text-xs text-gray-500">
                  {waypoint.latitude.toFixed(6)}, {waypoint.longitude.toFixed(6)}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
        
        {pendingWaypoint && (
          <Marker position={[pendingWaypoint.lat, pendingWaypoint.lng]}>
            <Popup>
              <div className="text-sm">
                Click to add waypoint here
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
      
      {pendingWaypoint && (
        <AddWaypointModal
          position={pendingWaypoint}
          onSave={handleSaveWaypoint}
          onCancel={handleCancelWaypoint}
        />
      )}
      
      {isEditMode && (
        <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-3 z-[1000]">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-blue-500" />
            <span>Click map to add waypoints</span>
          </div>
        </div>
      )}
    </div>
  );
}