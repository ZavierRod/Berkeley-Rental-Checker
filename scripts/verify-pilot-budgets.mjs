import { gzipSync } from "node:zlib";
import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const webBuild = fileURLToPath(new URL("apps/web/.next/", root));
const publicDirectory = fileURLToPath(new URL("apps/web/public/", root));

const budgets = {
  browserJavaScriptGzipBytes: 360 * 1024,
  cssGzipBytes: 20 * 1024,
  largestPublicAssetBytes: 250 * 1024
};

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? files(path) : [path];
    })
  );
  return nested.flat();
}

function assertBudget(label, actual, budget) {
  if (actual > budget) {
    throw new Error(`${label} is ${actual} bytes; pilot budget is ${budget}.`);
  }
}

const staticFiles = await files(join(webBuild, "static"));
const browserJavaScriptGzipBytes = (
  await Promise.all(
    staticFiles
      .filter((file) => extname(file) === ".js")
      .map(async (file) => gzipSync(await readFile(file)).byteLength)
  )
).reduce((sum, value) => sum + value, 0);
const cssGzipBytes = (
  await Promise.all(
    staticFiles
      .filter((file) => extname(file) === ".css")
      .map(async (file) => gzipSync(await readFile(file)).byteLength)
  )
).reduce((sum, value) => sum + value, 0);
const publicAssets = await files(publicDirectory);
const assetSizes = await Promise.all(
  publicAssets.map(async (file) => ({
    bytes: (await stat(file)).size,
    file: relative(publicDirectory, file)
  }))
);
const largestAsset = assetSizes.sort(
  (left, right) => right.bytes - left.bytes
)[0] ?? {
  bytes: 0,
  file: "none"
};

assertBudget(
  "Total emitted browser JavaScript (gzip)",
  browserJavaScriptGzipBytes,
  budgets.browserJavaScriptGzipBytes
);
assertBudget("Total CSS (gzip)", cssGzipBytes, budgets.cssGzipBytes);
assertBudget(
  `Largest public asset (${largestAsset.file})`,
  largestAsset.bytes,
  budgets.largestPublicAssetBytes
);

process.stdout.write(
  `${JSON.stringify(
    {
      budgets,
      measured: {
        browserJavaScriptGzipBytes,
        cssGzipBytes,
        largestPublicAsset: largestAsset
      },
      status: "within-pilot-budgets"
    },
    null,
    2
  )}\n`
);
