let currentAudio: HTMLAudioElement | null = null;

export async function speakAgent(messageType: string): Promise<void> {
  let text = "";
  switch (messageType.toUpperCase()) {
    case "ANALYZING":
      text = "Checking location in London… verifying address and building type.";
      break;
    case "SAFE":
      text = "Office district confirmed. Vendor matches expected activity. Proceeding with payment.";
      break;
    case "SUSPICIOUS":
      text = "Some inconsistencies detected. Requesting additional verification.";
      break;
    case "FRAUD":
      text = "This location does not match the claimed warehouse activity. Payment blocked.";
      break;
    default:
      return;
  }

  try {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    
    if (!response.ok) {
        console.warn("TTS skipped/failed", response.status);
        return;
    }
    
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
    
    const audio = new Audio(url);
    currentAudio = audio;
    await audio.play();
  } catch (err) {
    console.error("TTS playback failed", err);
  }
}
