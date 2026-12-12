import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Crosshair, MapPin, X } from 'lucide-react';
import toast from 'react-hot-toast';

// Configure default Leaflet marker icon paths explicitly for Vite bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [20.5937, 78.9629];

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

function MapRecenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (typeof lat === 'number' && typeof lng === 'number') {
      map.setView([lat, lng], Math.max(map.getZoom(), 15));
    }
  }, [lat, lng, map]);
  return null;
}

export function LocationMapPreview({ location, height = '240px' }) {
  const lat = location?.lat;
  const lng = location?.lng;
  const hasCoords = typeof lat === 'number' && typeof lng === 'number';

  if (!hasCoords) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
        <MapPin className="mx-auto mb-2 h-5 w-5 text-slate-400" />
        GPS coordinates were not provided for this complaint.
        {location?.address && (
          <div className="mt-1 font-medium text-slate-700">
            Address: {location.address}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200" style={{ height }}>
      <MapContainer
        center={[lat, lng]}
        zoom={15}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[lat, lng]}>
          <Popup>
            <div className="text-xs">
              <div className="font-semibold">Reported Location</div>
              {location?.address && <div>{location.address}</div>}
              <div className="text-slate-500 mt-0.5">
                {lat.toFixed(5)}, {lng.toFixed(5)}
              </div>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

export default function LocationPicker({ value, onChange }) {
  const address = value?.address || '';
  const lat = typeof value?.lat === 'number' ? value.lat : null;
  const lng = typeof value?.lng === 'number' ? value.lng : null;
  const hasCoords = lat !== null && lng !== null;

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLat = Number(position.coords.latitude.toFixed(6));
        const nextLng = Number(position.coords.longitude.toFixed(6));
        onChange({
          address,
          lat: nextLat,
          lng: nextLng,
        });
        toast.success('Current GPS coordinates captured.');
      },
      (err) => {
        toast.error(err.message || 'Unable to retrieve your current location.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={address}
          onChange={(e) =>
            onChange({
              address: e.target.value,
              lat,
              lng,
            })
          }
          placeholder="Street address, landmark, or intersection (e.g., 120 Main St)"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20"
        />
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-[#E9F5ED] px-3.5 py-2.5 text-xs font-semibold text-[#176B45] hover:bg-emerald-100 transition-colors cursor-pointer"
        >
          <Crosshair className="h-4 w-4" />
          Use My Location
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <MapContainer
          center={hasCoords ? [lat, lng] : DEFAULT_CENTER}
          zoom={hasCoords ? 15 : 5}
          className="h-64 w-full z-0"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler
            onSelect={(nextLat, nextLng) =>
              onChange({
                address,
                lat: nextLat,
                lng: nextLng,
              })
            }
          />
          {hasCoords && (
            <>
              <MapRecenter lat={lat} lng={lng} />
              <Marker position={[lat, lng]} />
            </>
          )}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          {hasCoords
            ? `Pinned coordinates: ${lat}, ${lng}`
            : 'Click anywhere on the map or use GPS to drop a location pin (optional).'}
        </span>
        {hasCoords && (
          <button
            type="button"
            onClick={() => onChange({ address, lat: null, lng: null })}
            className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Clear pin
          </button>
        )}
      </div>
    </div>
  );
}
