/** Small, dependency-free file builders: certificate PDF and demo WAV audio. */
import crypto from "node:crypto";

/** A one-page, text-only PDF. Lines are drawn top to bottom. */
export function simplePdf(lines: { text: string; size?: number; gap?: number }[]): Buffer {
  const esc = (t: string) => t.replace(/[^\x20-\x7e]/g, "-").replace(/([\\()])/g, "\\$1");
  let y = 780;
  const ops: string[] = ["BT"];
  for (const l of lines) {
    const size = l.size ?? 12;
    y -= l.gap ?? size + 8;
    ops.push(`/F1 ${size} Tf 1 0 0 1 60 ${y} Tm (${esc(l.text)}) Tj`);
  }
  ops.push("ET");
  const stream = ops.join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

export function certificatePdf(c: {
  certificateNumber: string; officerName: string; serviceNumber: string; rank: string; agency: string;
  center: string; psychiatrist: string; license?: string; signedAt: string; validUntil: string;
}) {
  return simplePdf([
    { text: "ALETHIA", size: 22, gap: 0 },
    { text: "Fitness-for-Duty Certificate", size: 16 },
    { text: `Certificate no: ${c.certificateNumber}`, size: 11, gap: 30 },
    { text: `Officer: ${c.officerName}`, gap: 34 },
    { text: `Service no: ${c.serviceNumber}` },
    { text: `Rank: ${c.rank}` },
    { text: `Agency: ${c.agency}` },
    { text: `Test centre: ${c.center}` },
    { text: "Result: FIT FOR DUTY", size: 14, gap: 34 },
    { text: `Signed by: ${c.psychiatrist}${c.license ? ` (MDCN ${c.license})` : ""}`, gap: 30 },
    { text: `Signed on: ${c.signedAt}` },
    { text: `Valid until: ${c.validUntil}` },
    { text: "Check this certificate at /verify on the Alethia site.", size: 10, gap: 40 },
  ]);
}

export function newCertificateNumber(year: number) {
  return `ALT-${year}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

/** One second of a soft tone, as WAV. Used only for demo voice recordings. */
export function demoWav(freq = 440, seconds = 1): Buffer {
  const rate = 8000;
  const n = rate * seconds;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * freq * i) / rate) * 6000), 44 + i * 2);
  return buf;
}
