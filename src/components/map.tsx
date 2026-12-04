import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';

/**
 * A Leaflet map with OpenStreetMap tiles. Set VITE_MAP_TILES (and VITE_MAP_ATTRIBUTION) to use
 * another tile provider in production; the public OSM servers are for light use only.
 */
const TILES = import.meta.env.VITE_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = import.meta.env.VITE_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export type MapPin = { id: string; lat: number; lng: number; title: string; detail?: string; icon?: string };

const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** A round purple pin with a Material Symbol inside, like the plan list icons. */
function pinIcon(icon: string, selected: boolean) {
  return L.divIcon({
    className: '',
    html: `<div class="map-pin ${selected ? 'selected' : ''}"><span class="icon" style="font-size:18px">${escape(icon)}</span></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -34],
  });
}

export function PlacesMap({ pins, height = 320, selectedId, onSelect }: {
  pins: MapPin[]; height?: number; selectedId?: string | null; onSelect?: (id: string) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const markers = useRef(new Map<string, L.Marker>());

  useEffect(() => {
    if (!element.current) return;
    const instance = L.map(element.current, { scrollWheelZoom: false, attributionControl: true });
    L.tileLayer(TILES, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(instance);
    layer.current = L.layerGroup().addTo(instance);
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
    };
  }, []);

  // Redraw the pins and zoom to show all of them.
  const key = pins.map((p) => `${p.id}:${p.lat},${p.lng}:${p.title}`).join('|');
  useEffect(() => {
    const instance = map.current;
    const group = layer.current;
    if (!instance || !group) return;
    group.clearLayers();
    markers.current.clear();
    for (const pin of pins) {
      const marker = L.marker([pin.lat, pin.lng], { icon: pinIcon(pin.icon ?? 'location_on', false), title: pin.title, keyboard: true })
        .bindPopup(`<strong>${escape(pin.title)}</strong>${pin.detail ? `<br><span>${escape(pin.detail)}</span>` : ''}`)
        .on('click', () => onSelect?.(pin.id))
        .addTo(group);
      markers.current.set(pin.id, marker);
    }
    if (pins.length === 1) instance.setView([pins[0].lat, pins[0].lng], 14);
    else if (pins.length > 1) instance.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 15 });
    else instance.setView([30, 10], 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Highlight and open the selected pin (e.g. when its row in the list is clicked).
  useEffect(() => {
    for (const [id, marker] of markers.current) {
      const pin = pins.find((p) => p.id === id);
      marker.setIcon(pinIcon(pin?.icon ?? 'location_on', id === selectedId));
      if (id === selectedId) {
        marker.openPopup();
        map.current?.panTo(marker.getLatLng());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, key]);

  return <div ref={element} className="map" style={{ height }} role="region" aria-label="Map" />;
}
