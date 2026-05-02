import React, { useState, useEffect, useRef } from 'react';
import { Fingerprint, Mic, MicOff } from 'lucide-react';
import MapView from './components/MapView';
import InvoiceList from './components/InvoiceList';
import AIPanel from './components/AIPanel';
import { INVOICES, Invoice } from './lib/data';
import { submitInvoiceToAgents, fetchInvoiceWorkspace, fetchAllInvoices } from './lib/gemini';
import { speakAgent } from './lib/tts';

export type AppState = 'IDLE' | 'FLYING' | 'ANALYZING' | 'DONE';

export default function App() {
  const [appState, setAppState] = useState<AppState>('IDLE');
  const [invoices, setInvoices] = useState<Invoice[]>(INVOICES);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visibleLogs, setVisibleLogs] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const voiceEnabledRef = useRef(voiceEnabled);
  
  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);
  
  const selectedInvoice = invoices.find(i => i.id === selectedId) || null;

  useEffect(() => {
    // Component Mount: Load invoices from Context Engine
    fetchAllInvoices().then(docs => {
        if(docs && docs.length > 0) {
            setInvoices(prev => {
                const map = new Map(prev.map(p => [p.id, p]));
                docs.forEach(d => map.set(d.id, d));
                return Array.from(map.values());
            });
        }
    }).catch(console.error);
  }, []);

  const startPolling = (id: string) => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    
    let errorCount = 0;
    pollIntervalRef.current = setInterval(async () => {
      try {
        const workspace = await fetchInvoiceWorkspace(id);
        errorCount = 0; // reset on success
        
        setInvoices(prev => prev.map(inv => inv.id === id ? workspace : inv));
        
        if (workspace.id === selectedId) {
             setVisibleLogs(workspace.logs || []);
        }

        if (workspace.status === 'COMPLETED') {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setAppState('DONE');
          if (voiceEnabledRef.current && workspace.type && workspace.type !== 'pending') {
             speakAgent(workspace.type);
          }
        }
      } catch (e: any) {
        console.error("Polling error", e);
        errorCount++;
        // If it starts returning 404s (e.g. mock db reset after restart)
        // or gets too many HTML error responses from proxy, stop polling
        if (errorCount > 3 || (e.message && e.message.includes("Failed to fetch workspace"))) {
          console.warn("Stopping polling due to repeating errors or missing workspace.");
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          // Only show 'ANALYSIS ABORTED' if it was this specific one we were waiting for
          if (selectedId === id) {
             setAppState('DONE');
          }
        }
      }
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  const handleSelectInvoice = (id: string) => {
    if (appState === 'FLYING') return;
    
    setSelectedId(id);
    
    // @ts-ignore - status exists on fetched items
    const inv = invoices.find(i => i.id === id) as Invoice & { status?: string };
    
    if(inv) {
        setAppState('ANALYZING');
        setVisibleLogs(inv.logs || []);
        
        // Only active jobs have a status assigned, our static mock data does not
        // This prevents trying to poll for static hardcoded demo invoices
        if (inv.status && inv.status !== 'COMPLETED') {
            startPolling(inv.id);
            if (voiceEnabledRef.current) {
                speakAgent("ANALYZING");
            }
        } else {
            // For mock data or completed jobs
            setAppState('DONE');
            if (voiceEnabledRef.current && inv.type && inv.type !== 'pending') {
                speakAgent(inv.type);
            }
        }
    }
  };

  const handleFlyStart = () => {
    setAppState('FLYING');
  };

  const handleFlyEnd = () => {
    setAppState('ANALYZING');
  };

  const handleUpload = async (file: File) => {
    try {
      setIsUploading(true);
      const newId = await submitInvoiceToAgents(file);
      
      const placeholder: Invoice & { status?: string } = {
          id: newId,
          company: "Ingesting Data...",
          description: "",
          amount: "",
          type: "pending" as any,
          coords: [-0.1278, 51.5074],
          zoom: 14.5,
          pitch: 60,
          bearing: 20,
          logs: ["Pipeline Initiated... Waiting for Extraction Agent"],
          status: "pending"
      };

      setInvoices(prev => [placeholder, ...prev]);
      setIsUploading(false);
      handleSelectInvoice(newId);
      
    } catch (e) {
      console.error("Failed to submit invoice", e);
      setIsUploading(false);
      alert("Failed to connect to Multi-Agent pipeline. See console.");
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans text-slate-100 selection:bg-cyan-500/30">
      <MapView 
        selectedInvoice={selectedInvoice} 
        onFlyStart={handleFlyStart}
        onFlyEnd={handleFlyEnd} 
      />

      {/* Top Navigation Bar */}
      <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-b from-slate-950/90 to-transparent z-10 flex items-center px-8 justify-between pointer-events-none">
        <div className="flex items-center gap-3 pointer-events-auto">
          <Fingerprint className="w-8 h-8 text-cyan-400" />
          <div>
            <h1 className="font-display text-xl font-bold tracking-wider text-slate-100 flex items-center gap-2">
              REALITY<span className="text-cyan-400 opacity-80">CHECK</span>
            </h1>
            <p className="text-xs text-slate-400 tracking-[0.2em] uppercase">Autonomous Verification Node</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono text-slate-500 pointer-events-auto">
          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded transition-all ${
              voiceEnabled 
                ? 'bg-cyan-950/40 border border-cyan-500/30 text-cyan-400' 
                : 'bg-slate-900 border border-slate-700 text-slate-500 hover:text-slate-300'
            }`}
          >
            {voiceEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            AGENT VOICE: {voiceEnabled ? 'ON' : 'OFF'}
          </button>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            LONDON SECURE COMMS
          </div>
          <div className="px-3 py-1 rounded bg-slate-900 border border-slate-800">
            v3.1.0-beta
          </div>
        </div>
      </div>

      {/* Main UI Panels */}
      <div className="absolute inset-0 pt-24 pb-8 px-8 flex justify-between pointer-events-none">
        {/* Pointer events auto enabled on panels */}
        <div className="pointer-events-auto h-full flex flex-col justify-center">
          <InvoiceList 
            invoices={invoices} 
            selectedId={selectedId} 
            onSelect={handleSelectInvoice}
            disabled={appState === 'FLYING' || appState === 'ANALYZING'}
            onUpload={handleUpload}
            isUploading={isUploading}
          />
        </div>
        
        <div className="pointer-events-auto h-full flex flex-col justify-center">
          <AIPanel 
            invoice={selectedInvoice} 
            appState={appState} 
            visibleLogs={visibleLogs} 
          />
        </div>
      </div>
      
      {/* Cinematic Map Vignette Overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-slate-950/10 to-slate-950/80 z-0 mix-blend-multiply" />
    </div>
  );
}
