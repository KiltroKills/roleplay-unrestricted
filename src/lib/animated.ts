/**
 * Joins still frames into one moving picture, which CSS can use anywhere a
 * picture goes: behind letters, on buttons, around cards. A video cannot.
 * Browsers that can write WebP get an animated WebP, Safari an animated PNG.
 */

const ascii = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

const nameAt = (bytes: Uint8Array, at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));

/* ---------- WebP ---------- */

const uint24 = (n: number) => Uint8Array.of(n & 255, (n >> 8) & 255, (n >> 16) & 255);

function riffChunk(name: string, body: Uint8Array): Uint8Array {
  const size = new Uint8Array(4);
  viewOf(size).setUint32(0, body.length, true);
  return concat([ascii(name), size, body, new Uint8Array(body.length % 2)]);
}

/** The picture data of a still WebP, without its container. */
function webpFrame(file: Uint8Array): Uint8Array {
  const kept: Uint8Array[] = [];
  for (let at = 12; at + 8 <= file.length; ) {
    const size = viewOf(file).getUint32(at + 4, true);
    const end = at + 8 + size + (size % 2);
    if (['ALPH', 'VP8 ', 'VP8L'].includes(nameAt(file, at))) kept.push(file.subarray(at, end));
    at = end;
  }
  return concat(kept);
}

function joinWebp(frames: Uint8Array[], width: number, height: number, ms: number): Uint8Array<ArrayBuffer> {
  const size = concat([uint24(width - 1), uint24(height - 1)]);
  const body = concat([
    ascii('WEBP'),
    // The flag that says it moves.
    riffChunk('VP8X', concat([Uint8Array.of(2, 0, 0, 0), size])),
    // Six zeros: no background colour, and it loops for ever.
    riffChunk('ANIM', new Uint8Array(6)),
    ...frames.map((frame) =>
      riffChunk('ANMF', concat([new Uint8Array(6), size, uint24(ms), Uint8Array.of(2), webpFrame(frame)])),
    ),
  ]);
  const head = new Uint8Array(8);
  head.set(ascii('RIFF'));
  viewOf(head).setUint32(4, body.length, true);
  return concat([head, body]);
}

/* ---------- PNG ---------- */

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const uint32 = (n: number) => Uint8Array.of(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);

function pngChunk(name: string, body: Uint8Array): Uint8Array {
  const named = concat([ascii(name), body]);
  return concat([uint32(body.length), named, uint32(crc32(named))]);
}

function pngChunks(file: Uint8Array): { name: string; body: Uint8Array }[] {
  const chunks: { name: string; body: Uint8Array }[] = [];
  for (let at = 8; at + 12 <= file.length; ) {
    const size = viewOf(file).getUint32(at);
    chunks.push({ name: nameAt(file, at + 4), body: file.subarray(at + 8, at + 8 + size) });
    at += size + 12;
  }
  return chunks;
}

function joinPng(frames: Uint8Array[], width: number, height: number, ms: number): Uint8Array<ArrayBuffer> {
  const header = pngChunks(frames[0]).find((c) => c.name === 'IHDR');
  if (!header) throw new Error('unreadable frame');
  let order = 0;
  const parts = [
    frames[0].subarray(0, 8),
    pngChunk('IHDR', header.body),
    pngChunk('acTL', concat([uint32(frames.length), uint32(0)])),
  ];
  frames.forEach((frame, i) => {
    const wait = Uint8Array.of(ms >> 8, ms & 255, 1000 >> 8, 1000 & 255, 0, 0);
    parts.push(
      pngChunk('fcTL', concat([uint32(order++), uint32(width), uint32(height), new Uint8Array(8), wait])),
    );
    for (const { name, body } of pngChunks(frame)) {
      if (name !== 'IDAT') continue;
      parts.push(i === 0 ? pngChunk('IDAT', body) : pngChunk('fdAT', concat([uint32(order++), body])));
    }
  });
  parts.push(pngChunk('IEND', new Uint8Array(0)));
  return concat(parts);
}

/* ---------- Either ---------- */

/** One moving picture from equal-sized frames, `ms` apart. */
export async function joinFrames(frames: Blob[], width: number, height: number, ms: number): Promise<Blob> {
  const type = frames[0]?.type ?? '';
  const bytes = await Promise.all(frames.map(async (f) => new Uint8Array(await f.arrayBuffer())));
  const join = type === 'image/webp' ? joinWebp : joinPng;
  return new Blob([join(bytes, width, height, Math.round(ms))], { type });
}

/** The same moving picture with every frame shown `speed` times as briefly. */
export async function changeSpeed(picture: Blob, speed: number): Promise<Blob> {
  const bytes = new Uint8Array(await picture.arrayBuffer());
  const view = viewOf(bytes);
  if (nameAt(bytes, 0) === 'RIFF') {
    for (let at = 12; at + 8 <= bytes.length; ) {
      const size = view.getUint32(at + 4, true);
      if (nameAt(bytes, at) === 'ANMF') {
        const ms = view.getUint32(at + 20, true) & 0xffffff;
        bytes.set(uint24(Math.max(20, Math.round(ms / speed))), at + 20);
      }
      at += 8 + size + (size % 2);
    }
  } else {
    for (let at = 8; at + 12 <= bytes.length; ) {
      const size = view.getUint32(at);
      if (nameAt(bytes, at + 4) === 'fcTL') {
        view.setUint16(at + 28, Math.max(20, Math.round(view.getUint16(at + 28) / speed)));
        view.setUint32(at + 8 + size, crc32(bytes.subarray(at + 4, at + 8 + size)));
      }
      at += size + 12;
    }
  }
  return new Blob([bytes], { type: picture.type });
}
