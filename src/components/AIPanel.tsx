import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BrainCircuit, CheckCircle2, AlertTriangle, XOctagon } from 'lucide-react';
import { Invoice } from '../lib/data';
import { cn } from '../lib/utils';
import { AppState } from '../App';

interface AIPanelProps {
  invoice: Invoice | null;
  appState: AppState;
  visibleLogs: string[];
}

export default function AIPanel({ invoice, appState, visibleLogs }: AIPanelProps) {
  if (!invoice) {
    return (
      <motion.div 
        initial={{ x: 50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="glass-panel w-96 rounded-2xl p-6 flex flex-col items-center justify-center h-64 text-center text-slate-400"
      >
        <BrainCircuit className="w-12 h-12 mb-4 text-slate-600" />
        <p className="font-display">Awaiting input.</p>
        <p className="text-xs mt-2">Select a claim to initialize geographic verification.</p>
      </motion.div>
    );
  }

  const isDone = appState === 'DONE';

  return (
    <motion.div 
      initial={{ x: 50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="glass-panel w-[28rem] rounded-2xl flex flex-col overflow-hidden max-h-[calc(100vh-8rem)]" // Ensure max height and overflow
    >
      <div className="p-6 border-b border-slate-700/50 bg-slate-900/40 shrink-0">
        <div className="flex items-center gap-3 text-cyan-400 mb-2">
          <BrainCircuit className={cn("w-5 h-5", appState === 'ANALYZING' && "animate-pulse")} />
          <h2 className="font-display font-bold tracking-widest uppercase text-sm">Reality Verification</h2>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Target: {invoice.coords.join(', ')}</span>
          <span className="uppercase text-cyan-500/70 tracking-widest">{appState}</span>
        </div>
      </div>

      <div className="p-6 space-y-4 overflow-y-auto flex-1 min-h-[300px]">
        <AnimatePresence>
          {appState === 'FLYING' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-sm text-slate-500 font-mono italic"
            >
              Establishing connection to orbital satellite...
            </motion.div>
          )}

          {visibleLogs.map((log, index) => {
            const isLast = index === visibleLogs.length - 1 && index === invoice.logs.length - 1;
            
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={cn(
                  "text-sm font-mono leading-relaxed pl-4 border-l-2",
                  isLast && isDone 
                    ? invoice.type === 'safe' 
                      ? "text-cyan-300 border-cyan-500" 
                      : invoice.type === 'fraud' 
                        ? "text-red-400 border-red-500 font-bold"
                        : invoice.type === 'suspicious'
                          ? "text-amber-400 border-amber-500"
                          : "text-slate-300 border-slate-700"
                    : "text-slate-300 border-slate-700"
                )}
              >
                {log}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {isDone && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className={cn(
            "p-6 shrink-0 border-t",
            invoice.type === 'safe' ? "bg-cyan-950/30 border-cyan-900/50" : 
            invoice.type === 'fraud' ? "bg-red-950/30 border-red-900/50" : 
            invoice.type === 'suspicious' ? "bg-amber-950/30 border-amber-900/50" :
            "bg-slate-900/50 border-slate-800"
          )}
        >
          <div className="flex items-center gap-4">
            {invoice.type === 'safe' ? (
              <CheckCircle2 className="w-10 h-10 text-cyan-500" />
            ) : invoice.type === 'fraud' ? (
              <XOctagon className="w-10 h-10 text-red-500" />
            ) : invoice.type === 'suspicious' ? (
              <AlertTriangle className="w-10 h-10 text-amber-500" />
            ) : (
                <BrainCircuit className="w-10 h-10 text-slate-500" />
            )}
            
            <div>
              <div className="text-xs uppercase tracking-widest text-slate-400 mb-1">System Verdict</div>
              <div className={cn(
                "text-2xl font-display font-bold tracking-tight uppercase",
                invoice.type === 'safe' ? "text-cyan-400" : 
                invoice.type === 'fraud' ? "text-red-500" : 
                invoice.type === 'suspicious' ? "text-amber-400" :
                "text-slate-400"
              )}>
                {invoice.type === 'safe' ? "AUTO-PAY APPROVED" : 
                 invoice.type === 'fraud' ? "PAYMENT REFUSED" : 
                 invoice.type === 'suspicious' ? "FLAG FOR REVIEW" :
                 "ANALYSIS ABORTED"}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
