const { CircuitBreaker, CircuitBreakerOpenError } = require("steady-circuit-breaker");

async function main() {
  const healthyBreaker = createBreaker("healthy-service");
  const flakyBreaker = createBreaker("flaky-service");
  const offlineBreaker = createBreaker("offline-service", { minRequests: 2 });

  await runScenario({
    breaker: healthyBreaker,
    url: "http://localhost:4001/api/data",
    label: "Healthy dependency",
    iterations: 8,
  });

  await runScenario({
    breaker: flakyBreaker,
    url: "http://localhost:4002/api/data",
    label: "Flaky dependency",
    iterations: 10,
  });

  await runScenario({
    breaker: offlineBreaker,
    url: "http://localhost:4003/api/data",
    label: "Totally offline dependency",
    iterations: 6,
  });
}

async function runScenario({ breaker, url, label, iterations }) {
  console.log(`\n=== ${label} (${url}) ===`);

  for (let i = 1; i <= iterations; i += 1) {
    await delay(250);
    try {
      const response = await breaker.execute(() => fetchJson(url));
      console.log(`call #${i}: success -> ${JSON.stringify(response)}`);
    } catch (error) {
      if (error instanceof CircuitBreakerOpenError) {
        console.log(`call #${i}: short-circuited -> ${error.message}`);
        continue;
      }

      console.log(`call #${i}: failure -> ${error.message}`);
    }
  }
}

function createBreaker(name, overrides = {}) {
  const breaker = new CircuitBreaker({
    failureThreshold: 0.5,
    minRequests: 4,
    openTimeoutMs: 2_000,
    halfOpenMaxRequests: 2,
    ...overrides,
  });

  breaker.on("stateChange", ({ previous, current }) => {
    console.log(`[${name}] state changed from ${previous} to ${current}`);
  });
  breaker.on("success", ({ durationMs }) => {
    console.log(`[${name}] success (took ${durationMs.toFixed(2)}ms)`);
  });
  breaker.on("failure", ({ error }) => {
    console.log(`[${name}] failure recorded -> ${error.message}`);
  });
  breaker.on("reject", () => {
    console.log(`[${name}] rejected call while breaker OPEN`);
  });

  return breaker;
}

async function fetchJson(url) {
  const signal = AbortSignal.timeout(1_500);
  const response = await fetch(url, { signal });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`HTTP ${response.status} - ${body}`);
  }

  return response.json();
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

main().catch((error) => {
  console.error("Demo failed:", error);
  process.exitCode = 1;
});
