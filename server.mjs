import http from "node:http";

const PORT = 3000;

// A server is just a program listening on a port for incoming requests.
const server = http.createServer((req, res) => {
  // Every HTTP request has a method (GET, POST, ...) and a URL path.
  const { method, url } = req;
  console.log(`[${new Date().toISOString()}] ${method} ${url}`);

  // Tell the client we are returning JSON data.
  res.setHeader("Content-Type", "application/json");

  if (method === "GET" && url === "/") {
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        app: "EventEase",
        message: "Welcome to EventEase Backend (Module 1: Raw HTTP Server)",
      })
    );
    return;
  }

  if (method === "GET" && url === "/health") {
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        status: "ok",
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      })
    );
    return;
  }

  // Fallback for unknown routes: 404 Not Found.
  res.statusCode = 404;
  res.end(
    JSON.stringify({
      error: "Not Found",
      message: `Cannot ${method} ${url}`,
    })
  );
});

server.listen(PORT, () => {
  console.log(`EventEase raw HTTP server running at http://localhost:${PORT}`);
});
