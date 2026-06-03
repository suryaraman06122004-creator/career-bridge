import { createServer } from "http";
import { readFileSync, existsSync, statSync } from "fs";
import { join, extname } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function start(port) {
  const server = createServer((req, res) => {
    let path = join(root, req.url === "/" ? "index.html" : req.url.split("?")[0]);
    if (!existsSync(path) || statSync(path).isDirectory()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = extname(path);
    res.writeHead(200, { "Content-Type": types[ext] || "text/plain" });
    res.end(readFileSync(path));
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE" && port < 8090) {
      start(port + 1);
      return;
    }
    console.error(err.message);
    process.exit(1);
  });

  server.listen(port, () => {
    console.log(`Career Bridge running at http://localhost:${port}`);
  });
}

start(8080);
