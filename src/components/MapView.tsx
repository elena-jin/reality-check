import React, { useEffect, useState, useRef } from 'react';
import { APIProvider, Map, AdvancedMarker, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Invoice } from '../lib/data';

interface MapViewProps {
  selectedInvoice: Invoice | null;
  onFlyStart: () => void;
  onFlyEnd: () => void;
}

function StreetView({ location, heading }: { location: { lat: number, lng: number }, heading: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const streetViewLib = useMapsLibrary('streetView');

  useEffect(() => {
    if (!containerRef.current || !streetViewLib) return;
    
    new streetViewLib.StreetViewPanorama(containerRef.current, {
      position: location,
      pov: { heading: heading, pitch: 0 },
      zoom: 1,
      disableDefaultUI: true,
      panControl: true,
      zoomControl: true,
      clickToGo: true,
    });
  }, [location, heading, streetViewLib]);

  return <div ref={containerRef} className="w-full h-full" />;
}

const mapId = 'DEMO_MAP_ID'; // Standard demo map ID that works across projects

function MapController({ selectedInvoice, onFlyStart, onFlyEnd }: MapViewProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedInvoice) return;

    onFlyStart();
    const duration = 3500;
    
    // Smooth transition to the location
    map.panTo({ lat: selectedInvoice.coords[1], lng: selectedInvoice.coords[0] });
    map.setZoom(selectedInvoice.zoom);
    map.setHeading(selectedInvoice.bearing);
    map.setTilt(selectedInvoice.pitch);

    const timeout = setTimeout(() => {
      onFlyEnd();
    }, duration);

    return () => clearTimeout(timeout);
  }, [map, selectedInvoice]);

  return null;
}

export default function MapView(props: MapViewProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const [streetView, setStreetView] = useState(false);

  // If no API key, show message
  if (!apiKey) {
    return (
      <div className="absolute inset-0 w-full h-full bg-slate-950 flex flex-col items-center justify-center text-slate-400 p-8">
        <div className="max-w-md text-center bg-slate-900 border border-slate-700/50 p-6 rounded-2xl glass-panel">
          <h2 className="text-xl text-cyan-400 font-display mb-4">Google Maps API Required</h2>
          <p className="mb-4">To view "real life" locations and Street View, please configure your Google Maps API Key.</p>
          <ol className="text-left text-sm space-y-2 mb-4 bg-black/30 p-4 rounded-lg">
            <li>1. Open the <b>Settings</b> / <b>Secrets</b> panel in AI Studio.</li>
            <li>2. Add a new secret named <code>VITE_GOOGLE_MAPS_API_KEY</code>.</li>
            <li>3. Paste your Google Maps API key (with Maps JavaScript API enabled).</li>
          </ol>
        </div>
      </div>
    );
  }

  const center = props.selectedInvoice 
    ? { lat: props.selectedInvoice.coords[1], lng: props.selectedInvoice.coords[0] }
    : { lat: 51.5074, lng: -0.1278 };

  return (
    <div className="absolute inset-0 w-full h-full bg-slate-950">
      <APIProvider apiKey={apiKey}>
        <div className="w-full h-full relative">
          <Map
            defaultCenter={{ lat: 51.5074, lng: -0.1278 }}
            defaultZoom={14.5}
            defaultTilt={65}
            defaultHeading={25}
            disableDefaultUI={true}
            mapId={mapId}
          >
            <MapController {...props} />
            
            {props.selectedInvoice && (
              <AdvancedMarker position={{ lat: props.selectedInvoice.coords[1], lng: props.selectedInvoice.coords[0] }}>
                <div className="marker-container">
                  <div className={`pulse-marker pulse-marker-${props.selectedInvoice.type}`}></div>
                </div>
              </AdvancedMarker>
            )}
          </Map>

          {/* Street view toggle */}
          {props.selectedInvoice && (
            <div className="absolute bottom-8 right-8 z-50 pointer-events-auto">
              <button 
                onClick={() => setStreetView(!streetView)}
                className="bg-slate-900/80 backdrop-blur border border-slate-700 hover:border-cyan-500/50 text-cyan-400 px-6 py-3 rounded-full font-display uppercase tracking-widest text-xs transition-all shadow-lg"
              >
                {streetView ? "Close Real-Life View" : "Load Real-Life View"}
              </button>
            </div>
          )}

          {/* Street view overlay */}
          {streetView && props.selectedInvoice && (
            <div className="absolute bottom-24 right-8 w-[500px] h-[350px] bg-slate-900 border-2 border-cyan-500/50 rounded-xl overflow-hidden shadow-2xl z-50 pointer-events-auto flex items-center justify-center">
              <StreetView location={{ lat: props.selectedInvoice.coords[1], lng: props.selectedInvoice.coords[0] }} heading={props.selectedInvoice.bearing} />
            </div>
          )}
        </div>
      </APIProvider>
    </div>
  );
}
