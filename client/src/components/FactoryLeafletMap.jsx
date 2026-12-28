import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function configuredCoordinate(value, fallback, limit) {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : fallback;
}

export const FACTORY_LOCATION = [
  configuredCoordinate(import.meta.env.VITE_FACTORY_LAT, -6.595, 90),
  configuredCoordinate(import.meta.env.VITE_FACTORY_LON, 106.79, 180),
];
const TILE_URL = import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_CREDIT = import.meta.env.VITE_MAP_TILE_ATTRIBUTION || '© OpenStreetMap contributors';
const TILE_CREDIT_URL = import.meta.env.VITE_MAP_ATTRIBUTION_URL || 'https://www.openstreetmap.org/copyright';

function pinIcon(kind, selected = false, mini = false) {
  const size = mini ? 18 : selected ? 34 : 28;
  const classes = ['factory-map-pin', `factory-map-pin-${kind}`, selected && 'is-selected', mini && 'is-mini']
    .filter(Boolean)
    .join(' ');
  return L.divIcon({
    className: 'factory-map-pin-host',
    html: `<span class="${classes}"><i></i></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function coordinates(store) {
  if (store.lat === null || store.lat === undefined || store.lon === null || store.lon === undefined || store.lat === '' || store.lon === '') return null;
  const lat = Number(store.lat);
  const lon = Number(store.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
    ? [lat, lon]
    : null;
}

export default function FactoryLeafletMap({ stores = [], selectedId = null, onSelect, interactive = true, mini = false }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const firstFitRef = useRef(false);
  const onSelectRef = useRef(onSelect);

  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: false,
      dragging: interactive,
      touchZoom: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
    }).setView(FACTORY_LOCATION, mini ? 10 : 11);

    L.tileLayer(TILE_URL, {
      minZoom: 3,
      maxZoom: 19,
      keepBuffer: 2,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;
    const resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resizeObserver?.observe(containerRef.current);

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      firstFitRef.current = false;
    };
  }, [interactive, mini]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const factoryMarker = L.marker(FACTORY_LOCATION, {
      icon: pinIcon('factory', false, mini),
      title: 'Lokasi pabrik',
      alt: 'Lokasi pabrik',
      keyboard: interactive,
      interactive,
      zIndexOffset: 1000,
    }).addTo(layer);
    if (!mini) {
      const factoryLabel = document.createElement('span');
      factoryLabel.textContent = 'Pabrik';
      factoryMarker.bindTooltip(factoryLabel, { permanent: true, direction: 'top', offset: [0, -12], className: 'factory-map-tooltip factory-map-tooltip-factory' });
    }

    const visibleStores = stores.map((store) => ({ store, point: coordinates(store) })).filter((entry) => entry.point);
    for (const { store, point } of visibleStores) {
      const chosen = String(store.id) === String(selectedId);
      const marker = L.marker(point, {
        icon: pinIcon(store.type || store.tone || 'safe', chosen, mini),
        title: store.name,
        alt: `Toko ${store.name}`,
        keyboard: interactive,
        interactive,
        zIndexOffset: chosen ? 500 : 0,
      }).addTo(layer);
      if (!mini) {
        const label = document.createElement('span');
        label.textContent = store.name;
        marker.bindTooltip(label, {
          permanent: chosen,
          direction: 'top',
          offset: [0, chosen ? -15 : -12],
          className: `factory-map-tooltip factory-map-tooltip-${store.type || store.tone || 'safe'}`,
        });
      }
      if (interactive) marker.on('click', () => onSelectRef.current?.(store.id));
    }

    const selected = visibleStores.find(({ store }) => String(store.id) === String(selectedId));
    if (selected) {
      L.polyline([FACTORY_LOCATION, selected.point], {
        color: '#147451',
        weight: mini ? 2 : 4,
        opacity: .82,
        dashArray: '8 8',
        lineCap: 'round',
      }).addTo(layer);
    }

    if (!firstFitRef.current && visibleStores.length) {
      const points = [FACTORY_LOCATION, ...visibleStores.map(({ point }) => point)];
      const bounds = L.latLngBounds(points);
      const samePoint = bounds.getNorthEast().equals(bounds.getSouthWest());
      if (samePoint) map.setView(FACTORY_LOCATION, mini ? 11 : 13);
      else map.fitBounds(bounds.pad(mini ? .14 : .2), { maxZoom: mini ? 12 : 14, animate: false });
      firstFitRef.current = true;
    }
  }, [stores, selectedId, interactive, mini]);

  return <div className={`factory-real-map${mini ? ' factory-real-map-mini' : ''}`} role="region" aria-label="Peta jalan dan lokasi toko">
    <div ref={containerRef} className="factory-real-map-canvas" aria-label="Peta jalan OpenStreetMap dan lokasi toko" />
    {interactive && <div className="factory-real-map-controls" aria-label="Kontrol peta">
      <button type="button" aria-label="Perbesar peta" onClick={() => mapRef.current?.zoomIn()}>+</button>
      <button type="button" aria-label="Perkecil peta" onClick={() => mapRef.current?.zoomOut()}>−</button>
      <button type="button" aria-label="Pusatkan ke pabrik" onClick={() => mapRef.current?.setView(FACTORY_LOCATION, 11)}>⌖</button>
    </div>}
    <a className="factory-real-map-attribution" href={TILE_CREDIT_URL} target="_blank" rel="noreferrer">{TILE_CREDIT}</a>
  </div>;
}
