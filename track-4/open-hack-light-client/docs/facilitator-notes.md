# Facilitator Notes

## Learning Goals

By the end of the activity, learners should be able to explain:

- why a light client is different from a hosted RPC provider.
- how Substrate Connect uses smoldot in the browser.
- how JSON-RPC requests and subscriptions are shaped.
- why request timeouts and response draining matter for frontend UX.
- when to choose a direct smoldot integration, Substrate Connect, Dedot, or a
  higher-level API.

## Suggested Agenda

| Time | Activity |
| --- | --- |
| 10 minutes | Explain full nodes, RPC nodes, and light clients. |
| 10 minutes | Walk through `src/light-client.js`. |
| 15 minutes | Run the app and connect to Westend. |
| 15 minutes | Send JSON-RPC calls and inspect responses. |
| 10 minutes | Subscribe to finalized heads. |
| 15 minutes | Compare Substrate Connect with `src/raw-smoldot-json-rpc.js`. |
| 15 minutes | Discuss production tradeoffs and extension ideas. |

## Demo Checklist

- Install dependencies before the workshop starts.
- Open the app in a Chromium-based browser and one Firefox-based browser.
- Keep a centralized RPC explorer open for comparison only.
- Warn learners that the first light-client sync can be slower than a hosted
  RPC request.

## Common Debugging Paths

### The App Never Connects

Check browser console errors first. Corporate networks and VPNs sometimes block
peer-to-peer connections used by light clients.

### Requests Time Out

Wait for initial sync, then retry. If repeated calls time out, disconnect and
create a fresh light-client session.

### Finalized Heads Do Not Appear

Confirm the subscription request returned an id in the JSON-RPC log. If it did,
leave the tab open for another minute before restarting the client.

### Learners Ask Where Dedot Fits

Dedot can sit above the provider layer and give a friendlier typed client API.
This workshop intentionally starts with plain JSON-RPC first so learners see
what the light client is doing before adding higher-level abstractions.

## Extension Ideas

- Add a network selector for Polkadot, Kusama, and Westend.
- Add a typed Dedot client on top of the light-client provider.
- Show a block details view after each finalized-head notification.
- Add a parachain exercise that connects the relay chain first.
- Cache the last successful response in local storage for offline comparison.
