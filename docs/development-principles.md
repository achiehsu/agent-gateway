# Agent Gateway Development Principles

## Core Rule

Prefer solving integration requirements in Agent Gateway. Modify OpenClaw only when the behavior is truly runtime-owned.

## Keep In Gateway

- Browser/backend protocol adaptation.
- Session routing and mapping between external conversation IDs and runtime session IDs.
- Tenant, user, and memory-scope policy enforcement.
- WebSocket connection lifecycle, reconnect handling, heartbeat, and backpressure.
- Event envelope normalization between Backend and Runtime.
- Runtime selection, health checks, and failover policy.
- Audit logs, metrics, request tracing, and operational visibility.

## Consider OpenClaw Changes Only When

- The agent runtime cannot expose a required capability through the existing protocol.
- The behavior must run inside the same execution context as tools, model calls, or memory internals.
- Gateway-side adaptation would duplicate or corrupt runtime state.
- The change improves runtime semantics for all clients, not only this gateway.

## Maintenance Expectation

Agent Gateway should absorb product-specific integration pressure. OpenClaw should stay close to a runtime boundary so upstream snapshots can still be imported with minimal conflict.

## Planning Reference

See [architecture-plan.md](architecture-plan.md) for the phased implementation plan, responsibility boundaries, session model, and initial protocol shape.
