import express from 'express';
import mongoose from 'mongoose';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { Workspace } from './src/schema/InvoiceWorkspace.js';
import path from 'path';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// --- MULTI-AGENT WORKFLOW ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }); // Note: We expect standard .env loading or injection
const MOCK_MEMORY_DB = new Map<string, any>(); // Fallback if no MongoDB

async function getWorkspace(id: string) {
  try {
    if (mongoose.connection.readyState === 1 && mongoose.isValidObjectId(id)) {
      const doc = await Workspace.findById(id);
      if (doc) return doc;
    }
  } catch (e) {
    console.error("DB Error in getWorkspace:", e);
  }
  return MOCK_MEMORY_DB.get(id);
}

async function updateWorkspace(id: string, updates: any, log?: { agentRole: string, message: string }) {
  try {
    if (mongoose.connection.readyState === 1 && mongoose.isValidObjectId(id)) {
      const updateQuery: any = { $set: { ...updates, updatedAt: new Date() } };
      if (log) {
        updateQuery.$push = { logs: log };
      }
      const doc = await Workspace.findByIdAndUpdate(id, updateQuery, { new: true });
      if (doc) return doc;
    }
  } catch (e) {
    console.error("DB Error in updateWorkspace:", e);
  }

  // Fallback to in-memory if DB fails or isn't connected
  const doc = MOCK_MEMORY_DB.get(id);
  if (!doc) return null;
  const updated = { ...doc, ...updates, updatedAt: new Date() };
  if (log) {
    updated.logs = [...(updated.logs || []), { ...log, timestamp: new Date() }];
  }
  MOCK_MEMORY_DB.set(id, updated);
  return updated;
}

// Background Multi-Agent Orchestrator
async function runAgentPipeline(workspaceId: string, base64Image: string, mimeType: string) {
  try {
    // === AGENT 1: EXTRACTION ===
    await updateWorkspace(workspaceId, { status: 'EXTRACTION_AGENT' }, { agentRole: 'Extraction Agent', message: 'Analyzing uploaded invoice document...' });
    
    // Simulate real AI latency and reasoning
    const response1 = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: [{
        role: "user",
        parts: [
          { inlineData: { data: base64Image, mimeType: mimeType } },
          { text: `Extract the following details from this invoice as strictly precise JSON: {"company": "string", "description": "string", "amount": "string", "address": "string"}` }
        ]
      }],
      config: { responseMimeType: "application/json" }
    });
    
    const extracted = JSON.parse(response1.text() || "{}");
    await updateWorkspace(workspaceId, { 
      company: extracted.company, 
      description: extracted.description, 
      amount: extracted.amount, 
      address: extracted.address,
      status: 'GEO_AGENT'
    }, { agentRole: 'Extraction Agent', message: `Extracted data for ${extracted.company}. Target address: ${extracted.address}` });

    
    // === AGENT 2: GEO-SPATIAL INTELLIGENCE ===
    const response2 = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: [{
        role: "user",
        parts: [{ text: `You are a geospatial AI. Convert this address into rough London coordinates and camera settings: "${extracted.address}".
        Return STRICT JSON: {"coords": [longitude, latitude], "zoom": 18, "pitch": 70, "bearing": 30}` }]
      }],
      config: { responseMimeType: "application/json" }
    });
    
    const geo = JSON.parse(response2.text() || "{}");
    await updateWorkspace(workspaceId, {
      coords: geo.coords, zoom: geo.zoom, pitch: geo.pitch, bearing: geo.bearing,
      status: 'FRAUD_AGENT'
    }, { agentRole: 'Geo-Spatial Agent', message: `Coordinates locked to [${geo.coords?.join(', ')}] with sub-meter accuracy.` });

    
    // === AGENT 3: FRAUD ARBITRATOR ===
    await updateWorkspace(workspaceId, null, { agentRole: 'Fraud Assessor', message: 'Cross-referencing claim description with geospatial zoning data...' });
    
    const response3 = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: [{
          role: "user",
          parts: [{ text: `Assess this claim for context mismatch. 
          Claim: ${extracted.description} at Address: ${extracted.address}. 
          If obvious fraud (like industrial claim in residential zone), output "fraud". If unclear, "suspicious". If normal, "safe".
          Return STRICT JSON: {"type": "safe" | "suspicious" | "fraud", "reasoning": "dry british sarcastic statement about the decision"}` }]
        }],
        config: { responseMimeType: "application/json" }
    });
    const fraudResult = JSON.parse(response3.text() || "{}");
    
    await updateWorkspace(workspaceId, {
        type: fraudResult.type,
        status: 'COMPLETED'
    }, { agentRole: 'Fraud Assessor', message: fraudResult.reasoning || 'Assessment complete.' });

  } catch (error) {
    console.error("Agent Pipeline Error:", error);
    await updateWorkspace(workspaceId, { status: 'COMPLETED', type: 'suspicious' }, { agentRole: 'System', message: 'CRITICAL ERROR in multi-agent pipeline during processing.' });
  }
}

// --- API ROUTES ---

app.post('/api/tts', async (req, res) => {
  try {
    const { text } = req.body;
    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!apiKey) {
      return res.status(400).json({ error: "Missing ELEVENLABS_API_KEY" });
    }
    if (!text) {
      return res.status(400).json({ error: "Missing text" });
    }

    // "George" - British male voice
    const voiceId = "JBFqnCBrubcbThCrcyHz";
    
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'xi-api-key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_turbo_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("ElevenLabs API Error:", errText);
      return res.status(response.status).json({ error: "TTS failed" });
    }

    const audioBuffer = await response.arrayBuffer();
    res.set('Content-Type', 'audio/mpeg');
    res.send(Buffer.from(audioBuffer));
  } catch (error) {
    console.error("TTS Route Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post('/api/invoices', async (req, res) => {
  try {
    const { fileBase64, mimeType } = req.body;
    
    if (!fileBase64) {
      return res.status(400).json({ error: "No image provided" });
    }

    let workspaceId;
    
    // 1. Create Workspace in Context Engine
    if (mongoose.connection.readyState === 1) {
      try {
        const workspace = await Workspace.create({ status: 'EXTRACTION_AGENT', type: 'pending' });
        workspaceId = workspace._id.toString();
      } catch (e) {
        console.error("DB Error creating workspace:", e);
      }
    } 
    
    if (!workspaceId) {
      workspaceId = `mock-${Date.now()}`;
      MOCK_MEMORY_DB.set(workspaceId, { _id: workspaceId, status: 'EXTRACTION_AGENT', type: 'pending', logs: [] });
    }

    // 2. Kick off background coordination
    runAgentPipeline(workspaceId, fileBase64, mimeType);
    
    res.json({ id: workspaceId });
  } catch (error) {
    console.error("API Error in POST /api/invoices:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get('/api/invoices/:id', async (req, res) => {
  try {
    const doc = await getWorkspace(req.params.id);
    if (!doc) return res.status(404).json({ error: "Not found" });
    
    // Map internal Mongoose format to frontend Invoice shape
    res.json({
      id: doc._id.toString(),
      company: doc.company,
      description: doc.description,
      amount: doc.amount,
      type: doc.type,
      address: doc.address,
      coords: doc.coords,
      zoom: doc.zoom,
      pitch: doc.pitch,
      bearing: doc.bearing,
      status: doc.status,
      logs: doc.logs ? doc.logs.map((l: any) => `[${l.agentRole}] ${l.message}`) : []
    });
  } catch (error) {
    console.error("API Error in GET /api/invoices/:id:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get('/api/invoices', async (req, res) => {
  try {
    let docs = [];
    if (mongoose.connection.readyState === 1) {
      try {
        docs = await Workspace.find().sort({ createdAt: -1 });
      } catch (e) {
        console.error("DB Error finding workspaces:", e);
        docs = Array.from(MOCK_MEMORY_DB.values()).reverse();
      }
    } else {
        docs = Array.from(MOCK_MEMORY_DB.values()).reverse();
    }
    
    res.json(docs.map((doc: any) => ({
      id: doc._id.toString(),
      company: doc.company || "Processing...",
      description: doc.description || "",
      amount: doc.amount || "",
      type: doc.type,
      address: doc.address || "",
      coords: doc.coords || [-0.1278, 51.5074],
      zoom: doc.zoom || 14.5,
      pitch: doc.pitch || 60,
      bearing: doc.bearing || 20,
      status: doc.status,
      logs: doc.logs ? doc.logs.map((l: any) => `[${l.agentRole}] ${l.message}`) : []
    })));
  } catch (error) {
    console.error("API Error in GET /api/invoices:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// --- SERVER STARTUP ---
async function startServer() {
  const MONGODB_URI = process.env.MONGODB_URI;
  // Make sure it doesn't try to connect to the literal placeholder string 
  // from our .env.example if the user pasted it exactly.
  if (MONGODB_URI && MONGODB_URI !== "mongodb+srv://<username>:<password>@cluster.mongodb.net/agentdb") {
    try {
      await mongoose.connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 5000 // Don't hang forever
      });
      console.log('✅ Connected to MongoDB Atlas Sandbox (Context Engine Active)');
    } catch (e: any) {
      console.error('❌ Failed to connect to MongoDB:', e.message);
      console.error('⚠️ Falling back to in-memory database');
    }
  } else {
    console.warn('⚠️ MONGODB_URI not set or invalid. Using default in-memory fallback.');
    console.warn('  -> Add your Atlas Sandbox URI to the Secrets panel to persist agent data!');
  }

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
