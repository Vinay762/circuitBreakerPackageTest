const express = require("express");

function startHealthyService() {
  const app = express();

  app.get("/api/data", (req, res) => {
    setTimeout(() => {
      res.json({
        service: "healthy",
        message: "Everything is fine",
        timestamp: new Date().toISOString(),
      });
    }, randomDelay(150, 200));
  });

  const port = 4001;
  const server = app.listen(port, () => {
    console.log(`[healthy-service] listening on http://localhost:${port}/api/data`);
  });
  server.on("close", () => {
    console.log("[healthy-service] server closed");
  });
  return server;
}

function startFlakyService() {
  const app = express();
  let requestCount = 0;

  app.get("/api/data", (req, res) => {
    requestCount += 1;
    const shouldFail = requestCount % 3 !== 0; // succeed once every three calls

    setTimeout(() => {
      if (shouldFail) {
        res.status(500).json({
          service: "flaky",
          message: "Intentional failure to trigger the circuit breaker",
          requestCount,
        });
        return;
      }

      res.json({
        service: "flaky",
        message: "Lucky call succeeded",
        requestCount,
      });
    }, randomDelay(200, 400));
  });

  const port = 4002;
  const server = app.listen(port, () => {
    console.log(`[flaky-service] listening on http://localhost:${port}/api/data`);
  });
  server.on("close", () => {
    console.log("[flaky-service] server closed");
  });
  return server;
}

function randomDelay(baseMs, jitterMs) {
  return baseMs + Math.floor(Math.random() * jitterMs);
}

const servers = [startHealthyService(), startFlakyService()];
console.log(
  "[offline-service] expected on http://localhost:4003 but intentionally not started to simulate a dependency that is down.",
);
console.log("Press CTRL+C to stop all microservices.");

process.on("SIGINT", () => {
  console.log("\nShutting down services...");
  servers.forEach((server) => server.close());
  process.exit(0);
});
