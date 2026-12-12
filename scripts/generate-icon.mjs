#!/usr/bin/env node

import { Buffer } from "node:buffer";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = join(repositoryRoot, "assets", "icon.svg");
const outputPath = join(repositoryRoot, "assets", "icon.png");

const source = readFileSync(sourcePath);
const renderer = new Resvg(source, {
  background: "rgba(0, 0, 0, 0)",
  fitTo: {
    mode: "width",
    value: 128,
  },
  font: {
    loadSystemFonts: true,
    defaultFontFamily: "Arial",
  },
});
const rendered = renderer.render();
const png = rendered.asPng();

if (rendered.width !== 128 || rendered.height !== 128) {
  throw new Error(`Icon must be 128x128, got ${rendered.width}x${rendered.height}`);
}

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (png.length < 24 || !png.subarray(0, 8).equals(pngSignature)) {
  throw new Error("Icon renderer did not create a valid PNG");
}

writeFileSync(outputPath, png);
process.stdout.write(`Generated ${outputPath}\n`);
