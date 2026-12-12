import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { MapPin, List, Map as MapIcon, Eye } from 'lucide-react';
import {
  PRIORITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from '../../utils/constants.js';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export default function AdminMapView({
  complaints = [],
  onViewDetails,
  darkMode = false,
}) {
  const [viewMode, setViewMode] = useState('map');

  const geocoded = complaints.filter(
    (c) =>
      typeof c.location?.lat === 'number' &&
      typeof c.location?.lng === 'number'
  );
  const ungeocoded = complaints.filter(
    (c) =>
      typeof c.location?.lat !== 'number' ||
      typeof c.location?.lng !== 'number'
  );

  const center =
    geocoded.length > 0
      ? [geocoded[0].location.lat, geocoded[0].location.lng]
      : [20.5937, 78.9629];

  const cardClass = `rounded-xl border p-5 ${
    darkMode
      ? 'border-slate-700 bg-slate-800 text-slate-100'
      : 'border-slate-200 bg-white text-slate-900 shadow-xs'
  }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Geographical Complaint Monitor</h2>
          <p className="text-xs text-slate-500">
            Showing {geocoded.length} complaint(s) with real GPS coordinates
            {ungeocoded.length > 0 &&
              ` (${ungeocoded.length} without GPS coordinates)`}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[#176B45] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            Map View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#176B45] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List View
          </button>
        </div>
      </div>

      {viewMode === 'map' ? (
        geocoded.length === 0 ? (
          <div className={cardClass}>
            <div className="py-10 text-center text-sm text-slate-500">
              <MapPin className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              No complaints in the current filter have GPS coordinates (`lat`,
              `lng`). CivicFix never fabricates map coordinates.
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs h-[520px]">
            <MapContainer
              center={center}
              zoom={11}
              className="h-full w-full z-0"
            >
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {geocoded.map((item) => (
                <Marker
                  key={item.complaintId}
                  position={[item.location.lat, item.location.lng]}
                >
                  <Popup>
                    <div className="min-w-[210px] space-y-1.5 text-xs">
                      <div className="font-mono text-[10px] text-slate-500">
                        #{item.complaintId}
                      </div>
                      <div className="font-bold text-slate-900">{item.title}</div>
                      <div className="text-slate-600">
                        {item.category} &bull; {item.department}
                      </div>
                      {item.location?.address && (
                        <div className="text-slate-600">
                          {item.location.address}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1 pt-1">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            PRIORITY_BADGE_CLASSES[item.priority] || ''
                          }`}
                        >
                          {item.priority}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            STATUS_BADGE_CLASSES[item.status] || ''
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewDetails && onViewDetails(item)}
                        className="mt-2 w-full rounded-md bg-[#176B45] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#125637] cursor-pointer"
                      >
                        View Details
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        )
      ) : (
        <div className={`${cardClass} divide-y divide-slate-200 dark:divide-slate-700`}>
          {complaints.map((item) => (
            <div
              key={item.complaintId}
              className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-semibold text-sm">{item.title}</div>
                <div className="text-slate-500">
                  {item.location?.address || 'No address'} &bull;{' '}
                  {typeof item.location?.lat === 'number'
                    ? `${item.location.lat}, ${item.location.lng}`
                    : 'Coordinates unavailable'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onViewDetails && onViewDetails(item)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-[#176B45] cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                Open
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
