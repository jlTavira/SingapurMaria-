import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const allowed = new Set(["index.html", "styles.css", "app.js", "math.js", "language.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "service-worker.js"]);

createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const name = path === "/" ? "index.html" : path.slice(1);
  if (!allowed.has(name)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  try {
    const content = await readFile(join(root, name));
    const type = types[extname(name)];
    res.writeHead(200, { "Content-Type": extname(name) === ".png" ? type : `${type}; charset=utf-8` });
    res.end(content);
  } catch (error) {
    console.error(`Error al leer ${name}:`, error);
    res.writeHead(500);
    res.end("Error al leer el archivo");
  }
}).listen(3000, "127.0.0.1", () => console.log("Abre http://localhost:3000"));
