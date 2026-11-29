#!/usr/bin/env ruby
# Zero-dependency local HTTP server for Narnia Treasure Hunt (works out of the box on macOS)
require 'webrick'

port = (ARGV[0] || 8080).to_i
root = File.expand_path(__dir__)

MIME_TYPES = {
  '.html' => 'text/html; charset=utf-8',
  '.css'  => 'text/css; charset=utf-8',
  '.js'   => 'application/javascript; charset=utf-8',
  '.mjs'  => 'application/javascript; charset=utf-8',
  '.json' => 'application/json; charset=utf-8',
  '.svg'  => 'image/svg+xml',
  '.png'  => 'image/png',
  '.ico'  => 'image/x-icon'
}.freeze

server = WEBrick::HTTPServer.new(
  Port: port,
  BindAddress: '127.0.0.1'
)

server.mount_proc '/' do |req, res|
  rel = req.path == '/' ? '/index.html' : req.path
  # Prevent path traversal
  clean = File.expand_path(File.join(root, rel))
  if clean.start_with?(root) && File.file?(clean)
    data = File.binread(clean)
    ext = File.extname(clean).downcase
    res.status = 200
    res['Content-Type'] = MIME_TYPES[ext] || 'application/octet-stream'
    res['Content-Length'] = data.bytesize.to_s
    res['Cache-Control'] = 'no-cache'
    res.body = data
  else
    res.status = 404
    res['Content-Type'] = 'text/plain; charset=utf-8'
    res.body = 'Not found'
  end
end

trap('INT') { server.shutdown }
trap('TERM') { server.shutdown }

puts "Narnia Treasure Hunt server running at http://localhost:#{port}"
$stdout.flush
server.start
