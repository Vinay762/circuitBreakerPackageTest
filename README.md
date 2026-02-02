## Circuit Breaker Playground

This repo spins up a couple of dummy microservices and a runner script that hammers them through [`steady-circuit-breaker`](https://www.npmjs.com/package/steady-circuit-breaker). The goal is to showcase three situations:

1. A healthy dependency that never fails.
2. A flaky dependency that starts tripping the breaker after enough consecutive failures.
3. A dependency that is completely offline (nothing is listening on the expected port).

### Project structure

- `server/startServices.js` – boots the “healthy” and “flaky” Express services on ports `4001` and `4002`.
- `demo/runBreakerDemo.js` – sequentially runs the three scenarios above, logging breaker events and call outcomes.

### Running the microservices

```bash
npm run start:services
```

The script keeps running (press `CTRL+C` to stop it). It starts:

- `http://localhost:4001/api/data` → always responds with JSON after a small delay.
- `http://localhost:4002/api/data` → fails two out of every three calls with a `500` to trip the breaker quickly.
- `http://localhost:4003/api/data` → intentionally left offline to emulate a dependency that is down.

> **Note:** The sandbox in this environment cannot bind to localhost ports, so I could not run the servers here. The code is ready; please execute the commands above on your machine to verify.

### Running the breaker demo

Start another terminal while the services are running and execute:

```bash
npm run demo
```

You will see output similar to:

```
=== Healthy dependency (http://localhost:4001/api/data) ===
[healthy-service] success (took 214.34ms)
call #1: success -> {"service":"healthy",...}
...

=== Flaky dependency (http://localhost:4002/api/data) ===
[flaky-service] failure recorded -> HTTP 500 ...
[flaky-service] state changed from CLOSED to OPEN
call #5: short-circuited -> Circuit breaker is open
...

=== Totally offline dependency (http://localhost:4003/api/data) ===
[offline-service] state changed from CLOSED to OPEN
call #3: short-circuited -> Circuit breaker is open
```

Each breaker listens for `stateChange`, `success`, `failure`, and `reject` events so you can watch the lifecycle as calls succeed/fail. Tweak the `CircuitBreaker` options in `demo/runBreakerDemo.js` to see how thresholds and probe counts influence behavior.
