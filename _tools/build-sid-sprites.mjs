import { writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";

const root = new URL("../", import.meta.url);
const size = 16;
const columns = 8;
const original = [
  "................",
  "..##......##....",
  "..###....###....",
  "..##########....",
  "..##########....",
  "..##o####o##....",
  "..##########....",
  "...###x####.....",
  "...#######......",
  "...########.....",
  "...########..##.",
  "...########..##.",
  "...###########..",
  "...##########...",
  "...########.....",
  "................",
];
const palette = {
  ".": [0, 0, 0, 0],
  "#": [34, 27, 35, 255],
  "o": [255, 221, 133, 255],
  "x": [218, 133, 144, 255],
};

function blank() {
  return original.map(() => Array(size).fill("."));
}
function base() {
  return original.map((row) => [...row]);
}
function row(image, y, x, pixels) {
  [...pixels].forEach((pixel, offset) => { image[y][x + offset] = pixel; });
}
function area(image, y, x, rows) {
  rows.forEach((pixels, offset) => row(image, y + offset, x, pixels));
}
function tail(image, lines) {
  for (let y = 6; y < size; y++) row(image, y, 11, ".....");
  lines.forEach(([y, x, pixels]) => row(image, y, x, pixels));
}
function flatEyes(image) {
  row(image, 5, 3, "########");
  row(image, 6, 3, "xx####xx");
}
function earsOut(image) {
  row(image, 1, 0, "................");
  row(image, 2, 0, "##.........###..");
  row(image, 3, 0, "##############..");
}
function mouth(image, expression) {
  if (expression === "open") area(image, 7, 5, ["xxx", "x#x", ".x."]);
  if (expression === "small") row(image, 7, 5, "#xx");
}
function shiftDown(image, start, end) {
  for (let y = end; y > start; y--) image[y] = [...image[y - 1]];
}
const twitchTail = [[9, 14, "##"], [10, 13, "###"], [11, 12, "###"], [12, 11, "###"], [13, 11, "#"]];
const highTail = [[6, 14, "#"], [7, 14, "##"], [8, 14, "##"], [9, 13, "###"], [10, 13, "##"], [11, 12, "###"], [12, 11, "###"], [13, 11, "#"]];
const fluffTail = [[5, 13, ".#."], [6, 12, ".###"], [7, 12, "###."], [8, 11, ".####"], [9, 11, "####."], [10, 11, ".####"], [11, 11, "###.."], [12, 11, "###.."], [13, 11, "##..."]];

const frames = new Map();
function frame(name, edit = () => {}, fresh = base) {
  const image = fresh();
  edit(image);
  frames.set(name, image);
}

frame("idle");
frame("look-left", image => row(image, 5, 3, "o####o##"));
frame("look-right", image => row(image, 5, 3, "##o####o"));
frame("dilated", image => area(image, 4, 3, ["ooo##ooo", "o#o##o#o", "ooo##ooo"]));
frame("narrow", image => row(image, 5, 3, "oo####oo"));
frame("half", image => row(image, 5, 3, "#o####o#"));
frame("closed", flatEyes);
frame("purr-low", image => { flatEyes(image); row(image, 7, 5, "xx#"); tail(image, twitchTail); });
frame("purr-high", image => { flatEyes(image); shiftDown(image, 8, 14); row(image, 7, 5, "#xx"); });
frame("ear-left", image => { row(image, 1, 1, "##."); row(image, 2, 1, "####"); });
frame("ear-right", image => { row(image, 1, 10, ".##"); row(image, 2, 9, "####"); });
frame("tail-up", image => tail(image, highTail));
frame("tail-twitch", image => tail(image, twitchTail));
frame("fluffed", image => { earsOut(image); row(image, 5, 3, "#o####o#"); tail(image, fluffTail); });
frame("airplane", image => { earsOut(image); row(image, 5, 3, "oo####oo"); row(image, 4, 3, "#x####x#"); });
frame("annoyed", image => { earsOut(image); row(image, 5, 3, "#o####o#"); row(image, 7, 5, "xxx"); tail(image, twitchTail); });
frame("swat-up", image => { earsOut(image); tail(image, fluffTail); area(image, 7, 0, ["##..", "###.", ".###", "..##"]); });
frame("swat-out", image => { earsOut(image); tail(image, fluffTail); area(image, 7, 0, ["....", "####", "####", "..##"]); });
frame("mouth-open", image => { mouth(image, "open"); row(image, 5, 3, "oo####oo"); });
frame("bite", image => { mouth(image, "open"); row(image, 8, 5, "xox"); });
frame("chew-left", image => { mouth(image, "small"); row(image, 8, 2, "##"); row(image, 7, 5, "xx#"); });
frame("chew-right", image => { mouth(image, "small"); row(image, 8, 9, "###"); row(image, 7, 5, "#xx"); });
frame("lick", image => { row(image, 7, 6, "x"); row(image, 8, 6, "x"); });
frame("queasy", image => { earsOut(image); flatEyes(image); row(image, 7, 5, "x#x"); tail(image, highTail); });
frame("gag", image => { earsOut(image); flatEyes(image); mouth(image, "open"); row(image, 9, 5, "oxo"); });
frame("spit", image => { earsOut(image); flatEyes(image); mouth(image, "open"); area(image, 9, 4, ["oo.o", ".oo.", "o.oo", "oxxo"]); });
frame("sick", image => { earsOut(image); flatEyes(image); row(image, 7, 5, "x#x"); });
frame("sleep-a", image => {
  area(image, 7, 2, ["##......##..", "###....###..", "############", "############", "#xx####xx###", "######x#####", "############", ".##########."]);
}, blank);
frame("sleep-b", image => {
  area(image, 7, 2, ["##......##..", "###....###..", "############", "#xx####xx###", "######x#####", "############", "############", ".##########."]);
}, blank);
frame("stretch-a", image => {
  area(image, 5, 11, ["..#..", "..##.", "...#.", "...#.", "..##.", "..##.", ".##..", "##..."]);
  area(image, 9, 1, ["##.....###", "###...####", "##########", "#xx######x", "############", "###...#####"]);
}, blank);
frame("stretch-b", image => {
  area(image, 7, 1, ["##.....##.....", "###...###...#.", "#########...##", "#xx###xx##..##", "####x#######..", "############..", "###...#####...", "##.....###...."]);
}, blank);
frame("box", image => {
  area(image, 8, 0, ["xoooooooooooox..", ".xxxooooooxxx...", ".ox########xo...", ".ox########xo...", ".xoooooooooox...", "..xxxxxxxxxx...."]);
}, base);
frame("peek", image => {
  area(image, 1, 0, [".########", ".########", ".########", ".########", ".########", ".xoooooox", ".x#o##o#x", ".x###x##x", ".xxxxxxxx"]);
}, blank);
frame("treat", image => area(image, 6, 5, [".oo.", "oxxo", "oxxo", ".oo."]), blank);
frame("spill", image => area(image, 6, 2, ["..o.....o...", ".....x......", ".o..oo...x..", "..ooxxoo....", ".ooxxxxxo.o.", "..ooxxxoo..."]), blank);

const names = [...frames.keys()];
const sheetWidth = columns * size;
const rows = Math.ceil(names.length / columns);
const sheetHeight = rows * size;
const data = Buffer.alloc(sheetHeight * (1 + sheetWidth * 4));

for (const [index, image] of [...frames.values()].entries()) {
  const xOffset = (index % columns) * size;
  const yOffset = Math.floor(index / columns) * size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pixel = palette[image[y][x]];
      if (!pixel) throw new Error("Unknown pixel in " + names[index]);
      data.set(pixel, (yOffset + y) * (1 + sheetWidth * 4) + 1 + (xOffset + x) * 4);
    }
  }
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(name, body) {
  const type = Buffer.from(name, "ascii");
  const header = Buffer.alloc(4);
  const footer = Buffer.alloc(4);
  header.writeUInt32BE(body.length);
  footer.writeUInt32BE(crc32(Buffer.concat([type, body])));
  return Buffer.concat([header, type, body, footer]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(sheetWidth, 0);
ihdr.writeUInt32BE(sheetHeight, 4);
ihdr[8] = 8;
ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(data)),
  chunk("IEND", Buffer.alloc(0)),
]);
const positions = Object.fromEntries(names.map((name, index) => [name, index]));
await writeFile(new URL("sid-sprites.png", root), png);
await writeFile(new URL("sid-frames.js", root), "// Generated by _tools/build-sid-sprites.mjs.\nwindow.SidFrames = " +
  JSON.stringify({ columns, rows, positions }, null, 2) + ";\n");
