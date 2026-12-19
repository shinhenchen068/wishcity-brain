// 把一堆截圖排成一張表（由左到右、由上到下，照給的順序），方便一次看很多格。
// 用法：node tools/contact-sheet.mjs <輸出.jpg> <一列幾張> <每張寬幾 px> <圖檔…>
//   例：node tools/contact-sheet.mjs /tmp/x/表.jpg 7 274 /tmp/x/15-orbital-greenhouse-ring_*.jpg
// 表上不寫檔名（一列幾張、順序自己記；shot-frames.mjs 的檔名照進度排，* 展開就是對的順序）。
// 每一格照比例縮到指定的寬度；同一列裡比較矮的圖靠上、下面留黑。
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const [out, colsArg, wArg, ...files] = process.argv.slice(2);
const cols = Number(colsArg), w = Number(wArg);
if (!out || !cols || !w || !files.length) { console.error('用法：node tools/contact-sheet.mjs <輸出.jpg> <一列幾張> <每張寬幾 px> <圖檔…>'); process.exit(2); }

const GAP = 4;
const cells = [];
for (const f of files) {
  const buf = await sharp(f).resize({ width: w }).jpeg({ quality: 90 }).toBuffer({ resolveWithObject: true });
  cells.push({ data: buf.data, h: buf.info.height });
}
const rows = Math.ceil(cells.length / cols);
const rowH = Array.from({ length: rows }, (_, r) => Math.max(...cells.slice(r * cols, (r + 1) * cols).map((c) => c.h)));
const width = cols * w + (cols - 1) * GAP, height = rowH.reduce((a, b) => a + b, 0) + (rows - 1) * GAP;
const composite = [];
let y = 0;
for (let r = 0; r < rows; r++) {
  cells.slice(r * cols, (r + 1) * cols).forEach((c, i) => composite.push({ input: c.data, left: i * (w + GAP), top: y }));
  y += rowH[r] + GAP;
}
await mkdir(dirname(resolve(out)), { recursive: true });
await sharp({ create: { width, height, channels: 3, background: { r: 18, g: 18, b: 22 } } }).composite(composite).jpeg({ quality: 82 }).toFile(resolve(out));
console.log(`${out}  ${width}×${height}  ${cells.length} 張`);
