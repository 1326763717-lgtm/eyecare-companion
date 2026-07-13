import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.cwd());
const port = Number(process.env.PORT || 4173);

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8"
};

function resolveRequestPath(url) {
  const decodedPath = decodeURIComponent(new URL(url, `http://localhost:${port}`).pathname);
  const safePath = normalize(decodedPath).replace(/^(\.\.[/\\])+/, "");
  const requestedPath = resolve(join(root, safePath));

  if (!requestedPath.startsWith(root)) {
    return null;
  }

  if (!existsSync(requestedPath)) {
    return null;
  }

  return statSync(requestedPath).isDirectory()
    ? join(requestedPath, "index.html")
    : requestedPath;
}

const server = createServer((request, response) => {
  const filePath = resolveRequestPath(request.url || "/");

  if (!filePath || !existsSync(filePath)) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  const headers = {
    "content-type": contentTypes[extname(filePath)] || "application/octet-stream"
  };
  if (filePath.endsWith("service-worker.js") || filePath.endsWith("index.html")) {
    headers["cache-control"] = "no-cache";
  }
  response.writeHead(200, headers);
  createReadStream(filePath).pipe(response);
});

server.listen(port, () => {
  console.log(`瞳心守护 PWA 本地预览: http://localhost:${port}`);
});
