export interface PdfInput {
  imageBase64: string;
  imageW: number;
  imageH: number;
  title: string;
  paramsText: string;
  measures: string;
}

function strToBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  let len = 0;
  for (const p of parts) len += p.length;
  const out = new Uint8Array(len);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function buildPdf(input: PdfInput): Uint8Array {
  const { imageBase64, imageW, imageH, title, paramsText, measures } = input;
  const imgBytes = b64ToBytes(imageBase64);

  const pageW = 595;
  const pageH = 842;
  const margin = 40;

  const maxImgW = pageW - margin * 2;
  const scale = Math.min(maxImgW / imageW, (pageH * 0.5) / imageH);
  const drawW = imageW * scale;
  const drawH = imageH * scale;
  const imgX = margin;
  const imgY = pageH - margin - drawH - 130;

  const lines: string[] = [];
  lines.push('BT');
  lines.push('/F1 16 Tf');
  lines.push(`${margin} ${pageH - margin - 10} Td`);
  lines.push(`(${escapePdf(title)}) Tj`);
  lines.push('ET');

  lines.push('q');
  lines.push(`${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${imgX.toFixed(2)} ${imgY.toFixed(2)} cm`);
  lines.push('/Im0 Do');
  lines.push('Q');

  let y = imgY - 24;
  lines.push('BT');
  lines.push('/F1 10 Tf');
  const allText = `Parametrlar:\n${paramsText}\n\nHisoblar:\n${measures}`;
  for (const rawLine of allText.split('\n')) {
    lines.push(`${margin} ${y.toFixed(2)} Td`);
    lines.push(`(${escapePdf(rawLine)}) Tj`);
    y -= 13;
  }
  lines.push('ET');

  const contentStream = lines.join('\n');
  const contentBytes = strToBytes(contentStream);

  const obj1 = strToBytes('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  const obj2 = strToBytes('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  const obj3 = strToBytes(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 5 0 R >> /XObject << /Im0 4 0 R >> >> /Contents 6 0 R >>\nendobj\n`);
  const imgHeader = strToBytes(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imageW} /Height ${imageH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
  const imgFooter = strToBytes('\nendstream\nendobj\n');
  const obj5 = strToBytes('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  const obj6Header = strToBytes(`6 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  const obj6Footer = strToBytes('\nendstream\nendobj\n');

  const header = strToBytes('%PDF-1.4\n');
  let offset = header.length;
  const off1 = offset; offset += obj1.length;
  const off2 = offset; offset += obj2.length;
  const off3 = offset; offset += obj3.length;
  const off4 = offset; offset += imgHeader.length + imgBytes.length + imgFooter.length;
  const off5 = offset; offset += obj5.length;
  const off6 = offset; offset += obj6Header.length + contentBytes.length + obj6Footer.length;

  const xrefOffset = offset;
  let xref = `xref\n0 7\n0000000000 65535 f \n`;
  xref += `${String(off1).padStart(10, '0')} 00000 n \n`;
  xref += `${String(off2).padStart(10, '0')} 00000 n \n`;
  xref += `${String(off3).padStart(10, '0')} 00000 n \n`;
  xref += `${String(off4).padStart(10, '0')} 00000 n \n`;
  xref += `${String(off5).padStart(10, '0')} 00000 n \n`;
  xref += `${String(off6).padStart(10, '0')} 00000 n \n`;
  const trailer = `trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return concatBytes(
    header,
    obj1,
    obj2,
    obj3,
    imgHeader,
    imgBytes,
    imgFooter,
    obj5,
    obj6Header,
    contentBytes,
    obj6Footer,
    strToBytes(xref),
    strToBytes(trailer)
  );
}

function escapePdf(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
