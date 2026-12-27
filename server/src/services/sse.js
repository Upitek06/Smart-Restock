// Server-Sent Events: server mendorong perubahan ke layar pabrik.
export function createHub() {
  const clients = new Set();
  const send = (text) => clients.forEach((res) => res.write(text));
  // Heartbeat supaya proxy hosting tidak memutus sambungan yang diam.
  const heartbeat = setInterval(() => send(': ping\n\n'), 25_000);
  heartbeat.unref();

  return {
    add(req, res) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write(': tersambung\n\n');
      clients.add(res);
      res.on('close', () => clients.delete(res));
    },
    broadcast(event, data) {
      send(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    },
    close() {
      clearInterval(heartbeat);
      clients.forEach((res) => res.end());
      clients.clear();
    },
  };
}
