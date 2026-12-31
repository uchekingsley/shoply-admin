import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, Radio } from 'lucide-react';
import type { RiderProfile } from '../types/admin';
import { AppColors } from '../lib/theme';

interface FleetMapProps {
  riders: RiderProfile[];
}

export function FleetMap({ riders }: FleetMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const token = (import.meta.env.VITE_MAPBOX_TOKEN || '').trim();

  const ridersWithCoords = riders.filter(
    (r) => typeof r.currentLat === 'number' && typeof r.currentLng === 'number'
  );
  const onlineCount = riders.filter((r) => r.isOnline).length;

  useEffect(() => {
    if (!token || !containerRef.current) return;
    mapboxgl.accessToken = token;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [3.3792, 6.5244], // Lagos center default
      zoom: 11,
    });
    mapRef.current = map;

    const markers: mapboxgl.Marker[] = [];
    for (const rider of ridersWithCoords) {
      const el = document.createElement('div');
      el.className = 'w-4 h-4 rounded-full border-2 border-white shadow';
      el.style.backgroundColor = rider.isOnline ? AppColors.freshLime : AppColors.offline;

      const popupContent = document.createElement('div');
      popupContent.style.fontFamily = 'sans-serif';
      popupContent.style.fontSize = '12px';

      const nameEl = document.createElement('strong');
      nameEl.textContent = rider.fullName || 'Shoply Rider';
      popupContent.appendChild(nameEl);
      popupContent.appendChild(document.createElement('br'));

      const metaEl = document.createElement('span');
      metaEl.textContent = `${rider.vehicleType} • ${rider.isOnline ? 'Online' : 'Offline'}`;
      popupContent.appendChild(metaEl);

      const popup = new mapboxgl.Popup({ offset: 18 }).setDOMContent(popupContent);
      const marker = new mapboxgl.Marker(el)
        .setLngLat([rider.currentLng as number, rider.currentLat as number])
        .setPopup(popup)
        .addTo(map);
      markers.push(marker);
    }

    return () => {
      markers.forEach((m) => m.remove());
      map.remove();
      mapRef.current = null;
    };
  }, [token, JSON.stringify(ridersWithCoords.map((r) => [r.id, r.currentLat, r.currentLng, r.isOnline]))]);

  if (!token) {
    return (
      <div className={`bg-[${AppColors.obsidian}] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="space-y-1">
          <div className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[${AppColors.freshLime}]`}>
            <Radio className="w-3.5 h-3.5" />
            <span>Mapbox Live Fleet Tracking</span>
          </div>
          <p className="text-sm text-white/80">
            {onlineCount} online rider(s) • {ridersWithCoords.length} with active GPS coordinates.
          </p>
          <p className="text-xs text-white/50">
            Set <code className={`text-[${AppColors.freshLime}]`}>VITE_MAPBOX_TOKEN</code> to render interactive Mapbox GL tiles.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ridersWithCoords.slice(0, 4).map((r) => (
            <span
              key={r.id}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-xs"
            >
              <MapPin className={`w-3.5 h-3.5 text-[${AppColors.freshLime}]`} />
              <span>
                {r.fullName || 'Rider'} ({r.currentLat?.toFixed(3)}, {r.currentLng?.toFixed(3)})
              </span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
      <div className={`px-5 py-3 bg-[${AppColors.obsidian}] text-white flex items-center justify-between text-xs font-semibold`}>
        <span>Mapbox Live Rider Fleet ({onlineCount} online)</span>
        <span className={`text-[${AppColors.freshLime}]`}>{ridersWithCoords.length} GPS pins active</span>
      </div>
      <div ref={containerRef} className="w-full h-72" />
    </div>
  );
}

