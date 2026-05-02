import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { FileText, ShieldAlert, ShieldCheck, Activity, Upload } from 'lucide-react';
import { Invoice } from '../lib/data';
import { cn } from '../lib/utils';

interface InvoiceListProps {
  invoices: Invoice[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  disabled: boolean;
  onUpload: (file: File) => void;
  isUploading: boolean;
}

export default function InvoiceList({ invoices, selectedId, onSelect, disabled, onUpload, isUploading }: InvoiceListProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUpload(e.target.files[0]);
    }
  };

  return (
    <motion.div 
      initial={{ x: -50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="glass-panel w-96 rounded-2xl flex flex-col h-[calc(100vh-8rem)] overflow-hidden"
    >
      <div className="p-6 border-b border-slate-700/50 bg-slate-900/40">
        <div className="flex items-center gap-3 text-cyan-400 mb-2 justify-between">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 animate-pulse" />
            <h2 className="font-display font-bold tracking-widest uppercase text-sm">Intercept Queue</h2>
          </div>
          <button 
            onClick={() => fileRef.current?.click()}
            disabled={disabled || isUploading}
            className="p-2 hover:bg-slate-800 rounded outline-none text-slate-300 transition-colors disabled:opacity-50"
            title="Upload Invoice"
          >
            <Upload className="w-4 h-4" />
          </button>
          <input type="file" ref={fileRef} className="hidden" accept="image/*" onChange={handleFileChange} />
        </div>
        <p className="text-slate-400 text-xs">Awaiting geographical verification before payment release.</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isUploading && (
          <div className="w-full text-center p-4 py-8 rounded-xl bg-slate-800/50 border border-slate-700 border-dashed text-slate-400 text-sm flex flex-col items-center">
            <Activity className="w-6 h-6 animate-spin text-cyan-500 mb-2" />
            Ingesting invoice data...
          </div>
        )}
        {invoices.map((inv) => {
          const isSelected = selectedId === inv.id;
          
          return (
            <button
              key={inv.id}
              onClick={() => onSelect(inv.id)}
              disabled={disabled && !isSelected}
              className={cn(
                "w-full text-left p-4 rounded-xl transition-all duration-300 border flex flex-col gap-2 relative overflow-hidden group",
                isSelected 
                  ? "bg-slate-800/80 border-cyan-500/50 shadow-[0_0_20px_rgba(6,182,212,0.15)]" 
                  : "bg-slate-900/40 border-slate-700/50 hover:bg-slate-800/50",
                (disabled && !isSelected) && "opacity-50 cursor-not-allowed"
              )}
            >
              {isSelected && (
                <motion.div 
                  layoutId="active-invoice-indicator"
                  className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-400"
                />
              )}
              
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2 text-slate-200 font-medium">
                  <FileText className="w-4 h-4 text-slate-400" />
                  {inv.id}
                </div>
                <div className="font-display text-slate-300 font-bold">{inv.amount}</div>
              </div>
              
              <div className="text-sm text-slate-400">
                <div className="font-semibold text-slate-300 mb-1">{inv.company}</div>
                <div className="text-xs line-clamp-1">{inv.description}</div>
              </div>

              {isSelected && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-2 pt-2 border-t border-slate-700/50 flex items-center justify-between text-xs text-cyan-400"
                >
                  <span>Verification in progress</span>
                  <span className="flex gap-1">
                    <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </span>
                </motion.div>
              )}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
