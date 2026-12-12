import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin } from 'lucide-react';

const DEFAULT_CENTER = [20.5937, 78.9629];

export function LocationMapPreview({ lat, lng, address }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || lat == null || lng == null) return;
    const map = L.map(containerRef.current, {
      center: [Number(lat), Number(lng)],
      zoom: 15,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    L.circleMarker([Number(lat), Number(lng)], {
      radius: 8,
      color: '#2383E2',
      fillColor: '#2383E2',
      fillOpacity: 0.75,
    })
      .addTo(map)
      .bindPopup(address || 'Reported Location');

    return () => {
      map.remove();
    };
  }, [lat, lng, address]);

  if (lat == null || lng == null) {
    return (
      <div className="rounded-xl bg-[#F7F7F5] border border-[#E5E5E3] p-4 text-xs text-[#9B9A97]">
        {address || 'Coordinates not available for map preview.'}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-48 w-full rounded-xl border border-[#E5E5E3] overflow-hidden z-0"
    />
  );
}

export default function LocationPicker({
  address,
  lat,
  lng,
  onAddressChange,
  onCoordsChange,
  error,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    if (!showMap || !mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = lat !== '' && lat != null ? Number(lat) : DEFAULT_CENTER[0];
    const initialLng = lng !== '' && lng != null ? Number(lng) : DEFAULT_CENTER[1];
    const initialZoom = lat !== '' && lng !== '' ? 15 : 5;

    const map = L.map(mapContainerRef.current).setView(
      [initialLat, initialLng],
      initialZoom
    );

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    if (lat !== '' && lng !== '') {
      markerRef.current = L.circleMarker([initialLat, initialLng], {
        radius: 8,
        color: '#2383E2',
        fillColor: '#2383E2',
        fillOpacity: 0.7,
      }).addTo(map);
    }

    map.on('click', (e) => {
      const { lat: clickedLat, lng: clickedLng } = e.latlng;
      const roundedLat = Number(clickedLat.toFixed(6));
      const roundedLng = Number(clickedLng.toFixed(6));

      if (markerRef.current) {
        markerRef.current.setLatLng([roundedLat, roundedLng]);
      } else {
        markerRef.current = L.circleMarker([roundedLat, roundedLng], {
          radius: 8,
          color: '#2383E2',
          fillColor: '#2383E2',
          fillOpacity: 0.7,
        }).addTo(map);
      }

      onCoordsChange(String(roundedLat), String(roundedLng));
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, [showMap]);

  function handleDetectLocation() {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = pos.coords.latitude.toFixed(6);
        const nextLng = pos.coords.longitude.toFixed(6);
        onCoordsChange(nextLat, nextLng);
        if (!address.trim()) {
          onAddressChange(`GPS (${Number(nextLat).toFixed(4)}, ${Number(nextLng).toFixed(4)})`);
        }

        if (mapInstanceRef.current) {
          const latNum = Number(nextLat);
          const lngNum = Number(nextLng);
          mapInstanceRef.current.setView([latNum, lngNum], 15);
          if (markerRef.current) {
            markerRef.current.setLatLng([latNum, lngNum]);
          } else {
            markerRef.current = L.circleMarker([latNum, lngNum], {
              radius: 8,
              color: '#2383E2',
              fillColor: '#2383E2',
              fillOpacity: 0.7,
            }).addTo(mapInstanceRef.current);
          }
        }
        setLocating(false);
      },
      (err) => {
        setGeoError(`Unable to detect location: ${err.message}`);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="complaint-address"
          className="block text-xs font-semibold text-[#191918]"
        >
          Location
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={locating}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2383E2] hover:underline disabled:opacity-50 cursor-pointer"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span>{locating ? 'Detecting GPS...' : 'Use Current Location'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5F5E5B] hover:text-[#191918] cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>{showMap ? 'Hide Map' : 'Pick on Map'}</span>
          </button>
        </div>
      </div>

      <input
        id="complaint-address"
        type="text"
        value={address}
        onChange={(e) => onAddressChange(e.target.value)}
        placeholder="Street address or landmark (e.g., 120 Main St, Downtown)"
        className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2] transition-colors"
      />

      <div className="grid grid-cols-2 gap-3">
        <input
          type="number"
          step="any"
          value={lat}
          onChange={(e) => onCoordsChange(e.target.value, lng)}
          placeholder="Latitude (optional)"
          aria-label="Latitude"
          className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3 py-2 text-xs text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2]"
        />
        <input
          type="number"
          step="any"
          value={lng}
          onChange={(e) => onCoordsChange(lat, e.target.value)}
          placeholder="Longitude (optional)"
          aria-label="Longitude"
          className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3 py-2 text-xs text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2]"
        />
      </div>

      {showMap && (
        <div className="space-y-1.5">
          <p className="text-[11px] text-[#9B9A97]">
            Click anywhere on the map to set latitude and longitude.
          </p>
          <div
            ref={mapContainerRef}
            className="h-56 w-full rounded-xl border border-[#E5E5E3] overflow-hidden z-0"
          />
        </div>
      )}

      {geoError && <p className="text-xs text-[#A5382B]">{geoError}</p>}
      {error && <p className="text-xs text-[#A5382B]">{error}</p>}
    </div>
  );
}
