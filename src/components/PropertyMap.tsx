import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type MapMouseEvent } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useEffect, useRef, useState } from 'react';
import { formatShortPrice } from '../lib/format';
import type { Property } from '../types/domain';

setWorkerUrl(workerUrl);

interface PropertyMapProps {
  properties: Property[];
  selectedId?: string | null;
  onSelect?: (property: Property) => void;
  className?: string;
  center?: [number, number]; // [lng, lat]
  zoom?: number;
  pickerMode?: boolean;
  onPickLocation?: (coords: { lat: number; lng: number }) => void;
}

export function PropertyMap({
  properties,
  selectedId,
  onSelect,
  className = 'h-full w-full',
  center = [80.6542, 16.5035],
  zoom = 12,
  pickerMode = false,
  onPickLocation,
}: PropertyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    try {
      const map = new MapLibreMap({
        container: containerRef.current,
        style: {
          version: 8,
          sources: {
            osm: {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '&copy; OpenStreetMap contributors',
            },
          },
          layers: [
            {
              id: 'osm-tiles',
              type: 'raster',
              source: 'osm',
              minzoom: 0,
              maxzoom: 19,
            },
          ],
        },
        center,
        zoom,
        attributionControl: { compact: true },
      });
      map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

      if (pickerMode && onPickLocation) {
        map.on('click', (e: MapMouseEvent) => {
          onPickLocation({ lat: Number(e.lngLat.lat.toFixed(5)), lng: Number(e.lngLat.lng.toFixed(5)) });
        });
      }

      map.on('error', () => {
        // Keep graceful map even if tile servers are unreachable
      });

      mapRef.current = map;
      return () => {
        map.remove();
        mapRef.current = null;
      };
    } catch {
      setWebglFailed(true);
    }
  }, [center[0], center[1], zoom, pickerMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    properties.forEach((prop) => {
      const el = document.createElement('button');
      el.type = 'button';
      const isSelected = selectedId === prop.id;
      el.className = [
        'rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums transition-transform duration-150 border shadow-sm cursor-pointer',
        isSelected
          ? 'bg-[#C4622D] text-[#F7F5F1] border-[#9E4D22] scale-110 z-20'
          : 'bg-[#0E1116] text-[#F7F5F1] border-[#2A303B] hover:scale-105',
      ].join(' ');
      el.textContent = pickerMode ? 'Pin' : formatShortPrice(prop.price, prop.listingType);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onSelect) onSelect(prop);
      });

      const marker = new Marker({ element: el }).setLngLat([prop.lng, prop.lat]).addTo(map);
      markersRef.current.push(marker);
    });

    if (properties.length === 1 && !pickerMode) {
      map.flyTo({ center: [properties[0].lng, properties[0].lat], zoom: 14, duration: 500 });
    }
  }, [properties, selectedId, onSelect, pickerMode]);

  // Graceful interactive SVG map fallback if WebGL is disabled in browser/sandbox
  if (webglFailed) {
    const lats = properties.map((p) => p.lat);
    const lngs = properties.map((p) => p.lng);
    const minLat = Math.min(16.46, ...(lats.length ? lats : [16.49])) - 0.01;
    const maxLat = Math.max(16.57, ...(lats.length ? lats : [16.52])) + 0.01;
    const minLng = Math.min(80.57, ...(lngs.length ? lngs : [80.62])) - 0.01;
    const maxLng = Math.max(80.72, ...(lngs.length ? lngs : [80.68])) + 0.01;

    return (
      <div
        className={`relative overflow-hidden rounded-[20px] border border-[#E4E0D9] bg-[#ECE8E0] dark:border-[#242933] dark:bg-[#171B22] ${className}`}
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(14,17,22,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,17,22,0.08) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <span className="absolute top-3 left-3 text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">
          Vijayawada Locality Grid
        </span>
        {properties.map((prop) => {
          const x = ((prop.lng - minLng) / (maxLng - minLng || 1)) * 84 + 8;
          const y = (1 - (prop.lat - minLat) / (maxLat - minLat || 1)) * 78 + 11;
          const isSelected = selectedId === prop.id;
          return (
            <button
              key={prop.id}
              type="button"
              onClick={() => onSelect?.(prop)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums transition-transform ${
                isSelected
                  ? 'z-20 scale-110 bg-[#C4622D] text-[#F7F5F1]'
                  : 'bg-[#0E1116] text-[#F7F5F1] hover:scale-105'
              }`}
            >
              {formatShortPrice(prop.price, prop.listingType)}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden rounded-[20px] border border-[#E4E0D9] dark:border-[#242933] ${className}`}
    />
  );
}
