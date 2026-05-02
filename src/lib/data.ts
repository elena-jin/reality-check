export type Invoice = {
  id: string;
  company: string;
  description: string;
  amount: string;
  type: 'safe' | 'suspicious' | 'fraud' | 'pending';
  address?: string;
  coords: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  logs: string[];
};

export const INVOICES: Invoice[] = [
  {
    id: 'INV-2026-001',
    company: 'CleanPro London',
    description: 'Monthly Office Cleaning - Canary Wharf',
    amount: '£4,250.00',
    type: 'safe',
    // One Canada Square area
    coords: [-0.0195, 51.5033], 
    zoom: 16.5,
    pitch: 65,
    bearing: 30,
    logs: [
      "Extracting geographic coordinates from invoice...",
      "Locating asset in London financial district...",
      "Checking zoning data... Commercial office block verified.",
      "Analyzing building footprint... Matches claimed cleaning scale.",
      "Seems legitimate. Carry on."
    ]
  },
  {
    id: 'INV-2026-042',
    company: 'Nexus Marketing',
    description: 'Q1 Digital Campaigns - Soho Studio',
    amount: '£12,800.00',
    type: 'suspicious',
    // Soho area
    coords: [-0.1365, 51.5136], 
    zoom: 17,
    pitch: 60,
    bearing: -20,
    logs: [
      "Extracting geographic coordinates from invoice...",
      "Locating asset in Soho creative district...",
      "Checking zoning data... Mixed-use residential/commercial detected.",
      "Analyzing building footprint... High turnover co-working space registered.",
      "Unclear usage. I'll let a human decide."
    ]
  },
  {
    id: 'INV-2026-089',
    company: 'Apex Logistics',
    description: 'Warehouse Logistics Storage - Q1',
    amount: '£85,000.00',
    type: 'fraud',
    // Chelsea residential street
    coords: [-0.1620, 51.4875], 
    zoom: 18.5, 
    pitch: 75,
    bearing: 45,
    logs: [
      "Extracting geographic coordinates from invoice...",
      "Checking zoning data...",
      "This invoice claims warehouse logistics storage.",
      "Cross-referencing satellite imagery and structural layout...",
      "This is a residential terraced building.",
      "Obviously.",
      "Payment blocked."
    ]
  }
];
