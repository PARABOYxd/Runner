'use client';

import React, { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';

export default function MapWidget() {
  const mapRef = useRef<any>(null);
  const circlesRef = useRef<any[]>([]);
  const lineRef = useRef<any>(null);
  const containerId = 'interactive-leaflet-map';

  const { currentDistrictId, districts, isSimulating, endSimulation } = useStore();
  const activeDistrict = districts[currentDistrictId];

  // Leaflet Dynamic Setup
  useEffect(() => {
    let active = true;
    let mapInstance: any = null;

    async function initLeaflet() {
      // Dynamically load Leaflet on client side
      const L = (await import('leaflet')).default;
      
      // Import CSS directly in client-side scope
      await import('leaflet/dist/leaflet.css');

      if (!active) return;

      const containerEl = document.getElementById(containerId);
      if (!containerEl) return;
      
      // Prevent Leaflet container already initialized error during React 19 strict mode re-renders
      if ((containerEl as any)._leaflet_id) {
        (containerEl as any)._leaflet_id = null;
      }

      mapInstance = L.map(containerId, {
        center: activeDistrict.coords,
        zoom: 14,
        zoomControl: false,
        attributionControl: false
      });

      // CartoDB Dark Matter tile setup
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 20
      }).addTo(mapInstance);

      if (active) {
        mapRef.current = mapInstance;
        drawHeatmaps(L, mapInstance, activeDistrict.coords);
      } else {
        mapInstance.remove();
      }
    }

    initLeaflet();

    return () => {
      active = false;
      mapRef.current = null;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, []);

  // Update center when district changes
  useEffect(() => {
    if (!mapRef.current || !activeDistrict || !activeDistrict.coords) return;
    
    import('leaflet')
      .then((LModule) => {
        const L = LModule.default;
        if (mapRef.current) {
          mapRef.current.setView(activeDistrict.coords, 14);
          drawHeatmaps(L, mapRef.current, activeDistrict.coords);
        }
      })
      .catch((err) => console.error("Error updating leaflet center: ", err));
  }, [currentDistrictId, activeDistrict]);

  // Handle active simulation updates
  useEffect(() => {
    if (!mapRef.current || !isSimulating || !activeDistrict || !activeDistrict.coords) return;
    
    let active = true;
    let interval: any = null;

    import('leaflet')
      .then((LModule) => {
        const L = LModule.default;
        if (!active || !mapRef.current) return;

        if (lineRef.current) {
          mapRef.current.removeLayer(lineRef.current);
        }

        const steps = 30;
        const startCenter = activeDistrict.coords;
        const pathPoints: [number, number][] = [];
        const distanceKm = 3.5 + Math.random() * 2.5;

        // Build dynamic mock coordinates
        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const radiusMultiplier = distanceKm * 0.001;
          const lat = startCenter[0] + Math.sin(angle) * radiusMultiplier * (0.4 + Math.random() * 0.1);
          const lng = startCenter[1] + Math.cos(angle * 2) * radiusMultiplier * (0.3 + Math.random() * 0.1);
          pathPoints.push([lat, lng]);
        }

        lineRef.current = L.polyline([], {
          color: '#ff5722',
          weight: 4,
          opacity: 0.85
        }).addTo(mapRef.current);

        let currentStep = 0;
        interval = setInterval(() => {
          if (!mapRef.current) {
            clearInterval(interval);
            return;
          }
          if (currentStep <= steps) {
            const pt = pathPoints[currentStep];
            lineRef.current.addLatLng(pt);
            mapRef.current.panTo(pt);

            // Path indicator particle marker
            L.circle(pt, {
              color: '#00e5ff',
              fillColor: '#00e5ff',
              fillOpacity: 0.6,
              radius: 12
            }).addTo(mapRef.current);

            currentStep++;
          } else {
            clearInterval(interval);
            endSimulation(distanceKm);
          }
        }, 150);
      })
      .catch((err) => console.error("Error loading leaflet in simulation: ", err));

    return () => {
      active = false;
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isSimulating]);

  function drawHeatmaps(L: any, mapObj: any, center: [number, number]) {
    // Clean old layers
    circlesRef.current.forEach(c => mapObj.removeLayer(c));
    circlesRef.current = [];

    const heatConfig = [
      { offset: [0, 0], radius: 350, opacity: 0.35, color: '#ff5722' },
      { offset: [0.003, 0.004], radius: 200, opacity: 0.25, color: '#00e5ff' },
      { offset: [-0.004, -0.002], radius: 250, opacity: 0.2, color: '#ff5722' },
      { offset: [0.002, -0.005], radius: 180, opacity: 0.3, color: '#39ff14' }
    ];

    heatConfig.forEach(p => {
      const lat = center[0] + p.offset[0];
      const lng = center[1] + p.offset[1];
      const circle = L.circle([lat, lng], {
        color: p.color,
        fillColor: p.color,
        fillOpacity: p.opacity,
        weight: 1,
        stroke: true
      }).addTo(mapObj);
      circlesRef.current.push(circle);
    });
  }

  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl border border-white/5 bg-[#0a0b0d]">
      <div id={containerId} className="w-full h-full" style={{ minHeight: '280px' }} />
      {/* Custom filter overlays inside Tailwind theme to colorize the tiles */}
      <style jsx global>{`
        .leaflet-container {
          filter: invert(100%) hue-rotate(180deg) brightness(85%) contrast(120%) saturate(150%);
          background: #07080a !important;
        }
        .leaflet-bar {
          border: none !important;
        }
      `}</style>
    </div>
  );
}
