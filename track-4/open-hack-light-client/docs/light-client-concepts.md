# Light Client Concepts

Most dapps begin by connecting to a remote JSON-RPC endpoint. That is easy, but
it gives the endpoint operator power over what the user sees. A light client
reduces that trust by verifying block headers locally and speaking to the
network directly from the browser.

## What smoldot Provides

smoldot is a lightweight Polkadot SDK client that can run in JavaScript. It
accepts a chain specification, joins the network, verifies consensus data, and
serves JSON-RPC responses to the application.

The direct model is:

1. start a smoldot client.
2. add a chain from a chain spec.
3. send stringified JSON-RPC requests.
4. pull responses from the chain response stream.
5. remove the chain and terminate the client when finished.

## What Substrate Connect Adds

Substrate Connect wraps the smoldot path in a browser-friendly provider layer.
It can use an installed light-client provider when available, or launch an
embedded smoldot instance in the page. For workshops, this is useful because
well-known chains such as Westend can be selected without asking each learner
to fetch a chain spec manually.

## Requests And Subscriptions

JSON-RPC has two patterns:

- request/response calls, such as `system_chain` and `system_health`.
- subscriptions, such as `chain_subscribeFinalizedHeads`.

For subscriptions, the first response returns a subscription id. Later messages
arrive as notifications with a method name and a result payload.

## Production Checklist

- show the selected chain and connection state clearly.
- handle slow initial sync with honest loading states.
- time out individual requests so the UI never waits forever.
- unsubscribe or disconnect when a view is closed.
- avoid issuing large batches of JSON-RPC requests before draining responses.
- keep a WebSocket fallback only when the product explicitly accepts the trust
  tradeoff.
