// Project-specific Philippine Peso (₱) emblem on warm paper / forest green tile.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function isPesoMark(nx, ny) {
  // Normalized coordinates [-1, 1]
  // Vertical stem on left-center
  const stem = nx >= -0.28 && nx <= -0.14 && ny >= -0.46 && ny <= 0.46;
  // Upper P bowl: center (-0.14, -0.14), outer radius 0.34, inner radius 0.20
  const bx = nx - (-0.14);
  const by = ny - (-0.14);
  const r2 = bx * bx + by * by;
  const bowlArc = nx >= -0.14 && r2 <= 0.36 * 0.36 && r2 >= 0.21 * 0.21;
  const bowlTop = nx >= -0.28 && nx <= -0.14 && ny >= -0.50 && ny <= -0.35;
  const bowlMid = nx >= -0.28 && nx <= -0.14 && ny >= 0.07 && ny <= 0.22;
  // Double horizontal Peso bars
  const bar1 = nx >= -0.42 && nx <= 0.42 && ny >= -0.25 && ny <= -0.15;
  const bar2 = nx >= -0.42 && nx <= 0.42 && ny >= -0.06 && ny <= 0.04;
  return stem || bowlArc || bowlTop || bowlMid || bar1 || bar2;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = ((x + 0.5) / n) * 2 - 1;
      const ny = ((y + 0.5) / n) * 2 - 1;
      const ink = isPesoMark(nx, ny);
      data.writeUIntBE(ink ? 0xf5f3ec : 0x275342, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
