import { Invoice } from "./data";

export async function submitInvoiceToAgents(file: File): Promise<string> {
  const fileReader = new FileReader();
  const fileAsBase64 = await new Promise<string>((resolve, reject) => {
    fileReader.onload = () => {
      const result = fileReader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    fileReader.onerror = reject;
    fileReader.readAsDataURL(file);
  });
  
  const response = await fetch('/api/invoices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileBase64: fileAsBase64, mimeType: file.type })
  });

  if (!response.ok) {
    throw new Error('Failed to submit to Agent Pipeline');
  }

  const { id } = await response.json();
  return id;
}

export async function fetchInvoiceWorkspace(id: string): Promise<Invoice & { status: string }> {
    const res = await fetch(`/api/invoices/${id}`);
    if (!res.ok) throw new Error("Failed to fetch workspace");
    try {
      return await res.json();
    } catch {
      throw new Error("Failed to parse JSON response");
    }
}

export async function fetchAllInvoices(): Promise<(Invoice & { status: string })[]> {
    const res = await fetch('/api/invoices');
    if (!res.ok) throw new Error("Failed to fetch invoices");
    try {
      return await res.json();
    } catch {
      throw new Error("Failed to parse JSON response");
    }
}
