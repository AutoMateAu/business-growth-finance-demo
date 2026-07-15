// Minimal zero-dependency static server for the Business Growth Finance demo.
// Run:  node serve.js       (then open http://127.0.0.1:5182/)
const http = require('http')
const fs = require('fs')
const path = require('path')

const PORT = 5182
const ROOT = __dirname

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.pdf': 'application/pdf',
  '.map': 'application/json',
}

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0])
  if (urlPath === '/') urlPath = '/index.html'
  // Prevent path traversal.
  const filePath = path.join(ROOT, path.normalize(urlPath))
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403)
    return res.end('Forbidden')
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
      return res.end('<h1>404</h1><p>Not found. <a href="/">Back to sign in</a></p>')
    }
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream' })
    res.end(data)
  })
})

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.log('Demo is already running at http://127.0.0.1:' + PORT + '/ — opening that.')
    process.exit(0)
  }
  throw e
})

server.listen(PORT, '127.0.0.1', () => {
  console.log('Business Growth Finance demo running at http://127.0.0.1:' + PORT + '/')
  console.log('Leave this window open. Close it to stop the demo.')
})
