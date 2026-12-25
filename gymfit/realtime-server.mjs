// Tells connected browsers whenever db.json changes. Run beside json-server:
//   node realtime-server.mjs [path/to/db.json]
import http from "node:http"
import fs from "node:fs"

const file = process.argv[2] || "db.json"
const clients = new Set()

if (!fs.existsSync(file)) {
  console.error(`Cannot find ${file}`)
  process.exit(1)
}

http
  .createServer((req, res) => {
    if (req.url !== "/events") return res.writeHead(404).end()
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*",
    })
    res.write("data: connected\n\n") // also makes a reconnecting browser refresh
    clients.add(res)
    req.on("close", () => clients.delete(res))
  })
  .listen(3002, () => console.log(`Watching ${file}, live updates on http://localhost:3002/events`))

// watchFile keeps working when the file is replaced rather than edited in place
fs.watchFile(file, { interval: 300 }, () => clients.forEach((res) => res.write("data: changed\n\n")))