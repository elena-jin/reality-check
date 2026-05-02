import mongoose from 'mongoose';

const agentLogSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  agentRole: { type: String, required: true },
  message: { type: String, required: true }
});

const invoiceWorkspaceSchema = new mongoose.Schema({
  company: { type: String },
  description: { type: String },
  amount: { type: String },
  type: { type: String, enum: ['safe', 'suspicious', 'fraud', 'pending'], default: 'pending' },
  address: { type: String },
  coords: { type: [Number] }, // [longitude, latitude]
  zoom: { type: Number },
  pitch: { type: Number },
  bearing: { type: Number },
  logs: [agentLogSchema],
  
  // Track the multi-agent workflow state
  status: { 
    type: String, 
    enum: ['IDLE', 'EXTRACTION_AGENT', 'GEO_AGENT', 'FRAUD_AGENT', 'COMPLETED'],
    default: 'EXTRACTION_AGENT'
  },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export const Workspace = mongoose.models.Workspace || mongoose.model('Workspace', invoiceWorkspaceSchema);
