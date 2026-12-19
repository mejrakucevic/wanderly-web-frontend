import 'leaflet/dist/leaflet.css';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../lib/theme';
import { Spinner } from './ui';

/**
 * World map of countries (Natural Earth, from the world-atlas package) drawn as shapes, without
 * map tiles. Visited countries are filled with the primary color, wishlist countries with peach.
 * The geometry (~750 kB) is loaded on first use, so other pages don't pay for it.
 */
export type CountryStatus = 'visited' | 'wishlist';
type CountryFeature = Feature<Geometry, { name: string; code: string | null }>;

type Position = number[];

/**
 * Russia and Fiji cross the 180° meridian, so a ring jumps from +180 to -180 and Leaflet draws a
 * stripe across the whole map. Shifting the rest of the ring by 360° keeps the shape in one piece.
 */
function unwrapRing(ring: Position[]): Position[] {
  let offset = 0;
  return ring.map((point, index) => {
    if (index > 0) {
      const jump = point[0] - ring[index - 1][0];
      if (jump > 180) offset -= 360;
      else if (jump < -180) offset += 360;
    }
    return [point[0] + offset, point[1]];
  });
}

function unwrap(geometry: Geometry): Geometry {
  if (geometry.type === 'Polygon') return { ...geometry, coordinates: geometry.coordinates.map(unwrapRing) };
  if (geometry.type === 'MultiPolygon') return { ...geometry, coordinates: geometry.coordinates.map((polygon) => polygon.map(unwrapRing)) };
  return geometry;
}

let geometry: Promise<FeatureCollection<Geometry, { name: string; code: string | null }>> | null = null;
function loadGeometry() {
  geometry ??= Promise.all([import('world-atlas/countries-50m.json'), import('topojson-client'), import('i18n-iso-countries')])
    .then(([atlas, topojson, iso]) => {
      const topology = (atlas.default ?? atlas) as unknown as Parameters<typeof topojson.feature>[0];
      const collection = topojson.feature(topology, topology.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>;
      return {
        type: 'FeatureCollection' as const,
        features: collection.features.map((feature) => {
          const code = feature.id ? iso.numericToAlpha2(String(feature.id)) ?? null : feature.properties.name === 'Kosovo' ? 'XK' : null;
          // Antarctica wraps the whole globe on purpose; everything else is unwrapped.
          const shape = feature.properties.name === 'Antarctica' ? feature.geometry : unwrap(feature.geometry);
          return { ...feature, geometry: shape, properties: { name: feature.properties.name, code } };
        }),
      };
    });
  return geometry;
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

type Props = {
  statuses: Record<string, CountryStatus>;
  selected?: string | null;
  onSelect?: (code: string, name: string) => void;
  /** Static map (Passport): no zoom, drag or clicks. */
  interactive?: boolean;
  height?: number | string;
  /** Change this to fly to a country (e.g. after picking it in search). */
  focus?: string | null;
  /** My cities, drawn as small dots on top of the countries. */
  dots?: { id: string; name: string; latitude: number; longitude: number; status: CountryStatus }[];
};

export function WorldMap({ statuses, selected = null, onSelect, interactive = true, height = 420, focus = null, dots = [] }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.GeoJSON | null>(null);
  const dotLayer = useRef<L.LayerGroup | null>(null);
  const handlers = useRef({ statuses, selected, onSelect });
  // The map's click and style callbacks read the latest props from here.
  useEffect(() => { handlers.current = { statuses, selected, onSelect }; });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const style = (feature?: CountryFeature): L.PathOptions => {
    const code = feature?.properties.code ?? '';
    const status = handlers.current.statuses[code];
    const isSelected = code !== '' && code === handlers.current.selected;
    return {
      weight: isSelected ? 2 : 0.6,
      color: isSelected ? css('--text') : css('--background'),
      fillColor: status === 'visited' ? css('--visited') : status === 'wishlist' ? css('--wishlist') : css('--land'),
      fillOpacity: 1,
    };
  };

  useEffect(() => {
    if (!element.current) return;
    const instance = L.map(element.current, {
      zoomControl: false,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
      boxZoom: false,
      keyboard: interactive,
      attributionControl: interactive,
      worldCopyJump: false,
      minZoom: 1,
      maxZoom: 7,
      maxBounds: [[-85, -200], [85, 200]],
      maxBoundsViscosity: 1,
      zoomSnap: 0.25,
    });
    instance.fitBounds([[-55, -170], [78, 180]]);
    if (interactive) L.control.zoom({ position: 'bottomright' }).addTo(instance);
    if (interactive) instance.attributionControl.addAttribution('Borders: <a href="https://www.naturalearthdata.com">Natural Earth</a>');
    map.current = instance;
    let cancelled = false;
    loadGeometry().then((collection) => {
      if (cancelled) return;
      layer.current = L.geoJSON(collection, {
        style: (feature) => style(feature as CountryFeature),
        onEachFeature: (feature, path) => {
          const { code, name } = (feature as CountryFeature).properties;
          if (!interactive || !code) return;
          path.bindTooltip(name, { sticky: true, direction: 'top', className: 'country-tooltip' });
          path.on('click', () => handlers.current.onSelect?.(code, name));
        },
      }).addTo(instance);
      dotLayer.current = L.layerGroup().addTo(instance); // above the countries
      setReady(true);
    }).catch(() => setFailed(true));
    // The map may mount inside a layout that is still sizing itself.
    const resize = new ResizeObserver(() => instance.invalidateSize());
    resize.observe(element.current);
    return () => {
      cancelled = true;
      resize.disconnect();
      instance.remove();
      map.current = null;
      layer.current = null;
      dotLayer.current = null;
    };
  }, [interactive]);

  // Redraw the city dots when my cities change.
  const { resolved: theme } = useTheme(); // colors come from CSS variables, so redraw when the theme changes
  const dotKey = `${theme}|${dots.map((d) => `${d.id}:${d.status}`).join('|')}`;
  useEffect(() => {
    const group = dotLayer.current;
    if (!group) return;
    group.clearLayers();
    for (const dot of dots) {
      const marker = L.circleMarker([dot.latitude, dot.longitude], {
        radius: 4,
        weight: 1.5,
        color: css('--background'),
        fillColor: dot.status === 'visited' ? css('--visited') : css('--wishlist'),
        fillOpacity: 1,
        interactive,
      });
      if (interactive) marker.bindTooltip(dot.name, { direction: 'top', className: 'country-tooltip' });
      marker.addTo(group);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dotKey covers the dots
  }, [dotKey, ready, interactive]);

  // Recolor when statuses or the selection change.
  const key = `${JSON.stringify(statuses)}|${selected}|${theme}`;
  useEffect(() => {
    layer.current?.setStyle((feature) => style(feature as CountryFeature));
  }, [key, ready]);

  // Fly to a country picked elsewhere (search).
  useEffect(() => {
    if (!focus || !ready || !layer.current || !map.current) return;
    const target = layer.current.getLayers().find((item) => ((item as L.Path & { feature?: CountryFeature }).feature)?.properties.code === focus) as L.Polygon | undefined;
    if (target) map.current.flyToBounds(target.getBounds(), { maxZoom: 5, padding: [40, 40], duration: 0.8 });
  }, [focus, ready]);

  return (
    <div className="world-map-wrap" style={{ height }}>
      <div ref={element} className="world-map" role={interactive ? 'application' : 'img'}
        aria-label={interactive ? 'World map. Click a country to mark it.' : `World map with ${Object.values(statuses).filter((s) => s === 'visited').length} visited countries`} />
      {!ready && !failed ? <div className="map-overlay"><Spinner /></div> : null}
      {failed ? <div className="map-overlay small muted">The map could not load. Reload the page to try again.</div> : null}
    </div>
  );
}
