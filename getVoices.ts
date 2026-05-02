import fs from 'fs';

async function run() {
  try {
    const res = await fetch('https://api.elevenlabs.io/v1/voices');
    const data = await res.json();
    console.log("English voices:", data.voices.map((v: any) => \`\${v.name}: \${v.voice_id}\`).slice(0, 20));
  } catch (err) {
    console.error(err);
  }
}
run();