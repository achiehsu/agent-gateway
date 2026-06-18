# Agent Gateway Architecture Plan

## Purpose

Agent Gateway is the service boundary between our product backend and OpenClaw-compatible agent runtimes.

The main goal is to keep product-specific integration, session policy, user isolation, protocol conversion, and operational control inside Agent Gateway. OpenClaw should remain a runtime implementation that can be upgraded from upstream snapshots with minimal conflict.

## Guiding Principle

Handle it in Agent Gateway when the requirement is about integration, routing, policy, protocol, lifecycle, or observability.

Modify OpenClaw only when the behavior is intrinsic to runtime execution and cannot be represented cleanly at the gateway boundary.

## Proposed Communication Path

```txt
Browser Client
  |
  |  HTTP request + SSE stream
  v
Backend / API Gateway
  |
  |  WebSocket
  v
Agent Gateway
  |
  |  WebSocket
  v
OpenClaw / Agent Runtime
```

## Responsibility Boundary

### Browser Client

- Sends user actions through normal HTTP APIs.
- Receives model output and run status through SSE.
- Handles UI-level retry, cancel, and display state.
- Does not connect directly to Agent Gateway or Agent Runtime.

### Backend / API Gateway

- Owns product authentication and authorization.
- Maps product user, tenant, and conversation concepts.
- Exposes HTTP and SSE APIs to Browser Client.
- Calls Agent Gateway over an internal WebSocket protocol.
- Does not embed OpenClaw runtime behavior.

### Agent Gateway

- Owns runtime routing and connection lifecycle.
- Maps product conversation IDs to runtime session IDs.
- Enforces session, memory, and tenant boundaries before calling runtime.
- Normalizes event envelopes between Backend and Runtime.
- Handles WebSocket heartbeat, reconnect, cancellation, timeout, and backpressure.
- Provides audit logs, metrics, traces, and runtime health state.
- Decides whether a requested behavior can stay in Gateway or requires OpenClaw changes.

### OpenClaw / Agent Runtime

- Executes agent runs.
- Owns model calls, tool execution, runtime memory mechanics, and MCP integration.
- Emits runtime events.
- Should avoid product-specific user, tenant, or frontend assumptions.

## Core Domain Model

| Concept | Owner | Meaning |
| --- | --- | --- |
| `tenantId` | Backend / Agent Gateway | Product tenant boundary. |
| `userId` | Backend / Agent Gateway | Product user identity. |
| `conversationId` | Backend | Product-visible conversation. |
| `agentSessionId` | Agent Gateway | Runtime session used to talk to OpenClaw. |
| `runId` | Agent Gateway / Runtime | One execution attempt inside a session. |
| `memoryScope` | Agent Gateway | Explicit memory isolation key. |
| `runtimeId` | Agent Gateway | Selected OpenClaw runtime instance. |

The most important rule is that `agentSessionId` must not be treated as the only identity boundary. Different users may create different runtime sessions, and memory access must be scoped by tenant and user policy.

## Initial Event Envelope

All WebSocket messages should use a stable envelope so Backend, Gateway, and Runtime can evolve independently.

```json
{
  "id": "evt_...",
  "type": "message.delta",
  "timestamp": "2026-06-18T00:00:00.000Z",
  "conversationId": "conv_...",
  "agentSessionId": "sess_...",
  "runId": "run_...",
  "payload": {}
}
```

### Initial Event Types

- `session.create`
- `session.created`
- `run.start`
- `run.started`
- `message.create`
- `message.created`
- `message.delta`
- `message.completed`
- `tool.call`
- `tool.result`
- `run.cancel`
- `run.cancelled`
- `run.completed`
- `run.failed`
- `session.status`
- `runtime.health`
- `error`

## Session And Memory Policy

Agent Gateway must make session and memory behavior explicit.

Recommended default:

- One `conversationId` can map to one active `agentSessionId`.
- Reset creates a new `agentSessionId` unless the caller explicitly asks to resume.
- Long-term memory access must require a `memoryScope`.
- `memoryScope` should normally include `tenantId` and `userId`.
- Cross-session recall is allowed only inside the same authorized memory scope.
- Cross-user recall is denied by default.

This prevents the case where different people appear to be speaking inside the same long-lived agent identity.

## Gateway-First Decision Rules

Keep the change in Agent Gateway when:

- It changes how product sessions map to runtime sessions.
- It changes how Backend and Runtime protocols are translated.
- It enforces user, tenant, memory, or tool access policy.
- It adds retries, timeout, cancellation, reconnect, heartbeat, or backpressure.
- It adds observability, audit logs, metrics, or tracing.
- It selects or load balances runtime instances.
- It hides OpenClaw-specific details from Backend.

Consider changing OpenClaw when:

- Runtime cannot perform a needed operation through any existing API or protocol.
- Tool execution, model execution, MCP behavior, or memory internals must change.
- Gateway adaptation would require duplicating runtime state.
- The behavior is generally useful to all OpenClaw clients, not only our product.
- The change reduces future snapshot merge conflicts rather than increasing them.

## Development Phases

### Phase 0: Project Foundation

Status: started.

- NestJS service skeleton.
- Health endpoint.
- Development principles.
- Architecture planning docs.
- Build, typecheck, lint, and audit baseline.

### Phase 1: Backend To Gateway Protocol

Goal: define the internal WebSocket API used by Backend / API Gateway.

Deliverables:

- WebSocket endpoint for Backend.
- Event envelope types.
- Session create/resume/cancel commands.
- Basic request validation.
- Correlation ID and request logging.
- In-memory session registry for local development.

### Phase 2: Runtime Adapter

Goal: connect Agent Gateway to OpenClaw-compatible runtime over WebSocket.

Deliverables:

- Runtime connection manager.
- Runtime health tracking.
- Runtime event normalization.
- Basic echo or mock runtime adapter for testing.
- OpenClaw runtime adapter behind an interface.

### Phase 3: Streaming Bridge

Goal: support end-to-end streaming from Runtime to Browser through Backend.

Deliverables:

- Backend-facing event stream contract.
- Runtime `message.delta` mapping.
- Completion and error mapping.
- Cancellation propagation.
- Timeout and disconnect behavior.

### Phase 4: Session And Memory Boundary

Goal: make identity and memory boundaries explicit before real users share the system.

Deliverables:

- `tenantId`, `userId`, `conversationId`, `agentSessionId`, `memoryScope` model.
- Session persistence adapter interface.
- Memory-scope policy checks.
- Reset/resume semantics.
- Tests for cross-user and cross-session isolation.

### Phase 5: Production Controls

Goal: make Gateway operationally maintainable.

Deliverables:

- Structured logging.
- Metrics.
- Runtime health checks.
- Connection limits.
- Rate limits.
- Audit events.
- Deployment configuration.

## Initial NestJS Module Plan

```txt
src/
  app.module.ts
  health/
  config/
  gateway-protocol/
    event-envelope.ts
    event-types.ts
    commands.ts
  sessions/
    session-registry.service.ts
    session-mapping.types.ts
  runtime/
    runtime-adapter.interface.ts
    runtime-connection.service.ts
    mock-runtime.adapter.ts
    openclaw-runtime.adapter.ts
  backend-ws/
    backend.gateway.ts
  observability/
    logger.ts
```

The first implementation can keep session state in memory. Persistence should be introduced only after the protocol and lifecycle are stable.

## Testing Strategy

- Unit tests for event envelope validation.
- Unit tests for session mapping and memory-scope policy.
- Adapter tests with mock runtime.
- End-to-end test for Backend WebSocket to mock Runtime streaming.
- Contract tests before changing OpenClaw behavior.

## Open Questions

- Should Backend or Agent Gateway own `conversationId` creation?
- Should Agent Gateway expose SSE directly for internal testing, or only WebSocket?
- What is the minimum OpenClaw runtime protocol we want to support first?
- Should reset always create a new runtime session, or allow configurable reset modes?
- What storage backend should persist session mappings after MVP?

