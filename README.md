# Agent Gateway

Agent Gateway is the boundary between the product backend and OpenClaw-compatible agent runtimes.

## Principle

Handle a requirement in Agent Gateway when it belongs to routing, protocol translation, session policy, authorization boundaries, connection lifecycle, observability, or runtime orchestration.

Change OpenClaw only when the required behavior is intrinsic to the agent runtime itself and cannot be cleanly represented at the gateway boundary.

## Initial Architecture

```txt
Browser Client
  │
  │  SSE + HTTP
  ▼
Backend / API Gateway
  │
  │  WebSocket
  ▼
Agent Gateway
  │
  │  WebSocket
  ▼
OpenClaw / Agent Runtime
```

## Development

```bash
npm install
npm run start:dev
```

Health check:

```txt
GET /api/health
```

## Docs

- [Architecture plan](docs/architecture-plan.md)
- [Development principles](docs/development-principles.md)
- [Communication architecture HTML](docs/agent-system-communication.html)
