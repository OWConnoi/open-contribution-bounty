# Snowbridge Architecture Breakdown

Submission for [OpenGuild bounty #19](https://github.com/openguild-labs/open-contribution-bounty/issues/19).

Snowbridge is a trustless bridge between Ethereum and Polkadot. Its design is
not a multisig custody model. Instead, each side verifies the other side with a
light-client style verifier, and off-chain relayers move proofs and messages
between chains.

This guide breaks the system into the parts a Substrate learner should
understand before building on top of Snowbridge or comparing it with other
bridging designs.

## Mental Model

A Snowbridge transfer is not "one chain calls another chain" directly. It is a
multi-step protocol:

1. the source chain emits or stores a message commitment.
2. a relayer observes the commitment.
3. the relayer submits the message and proof to the destination side.
4. the destination side verifies the proof against its light client.
5. the destination side dispatches the message to the correct local component.

The relayer transports data, but the verifier decides whether that data is
valid. That is the key trust boundary.

## High-Level Components

```mermaid
flowchart LR
  Ethereum["Ethereum"]
  Gateway["Gateway contracts"]
  Agent["Agent contracts"]
  Beefy["BEEFY light client on Ethereum"]
  Relayers["Off-chain relayers"]
  BridgeHub["Polkadot Bridge Hub"]
  EthClient["Ethereum beacon light client pallet"]
  Inbound["Inbound queue"]
  Outbound["Outbound queue"]
  AssetHub["Asset Hub and parachains"]

  Ethereum --> Gateway
  Gateway --> Agent
  Gateway --> Beefy
  Gateway <--> Relayers
  Relayers <--> BridgeHub
  BridgeHub --> EthClient
  BridgeHub --> Inbound
  BridgeHub --> Outbound
  Inbound --> AssetHub
  Outbound --> Relayers
```

## Polkadot Side

### Bridge Hub

Bridge Hub is the system parachain that hosts bridge-specific pallets and
connects bridge messages to XCM. It is the coordination point for Snowbridge on
the Polkadot side.

For Snowbridge, Bridge Hub performs three important jobs:

- tracks Ethereum finality through an Ethereum beacon light client pallet.
- accepts verified inbound Ethereum messages and converts them into XCM.
- commits outbound Polkadot messages so they can be proven on Ethereum.

### Ethereum Beacon Client Pallet

The Ethereum beacon client pallet tracks enough Ethereum consensus state for
Bridge Hub to verify Ethereum-origin messages. This lets the Polkadot side
check that an Ethereum event or message was finalized on Ethereum before it is
executed on Polkadot.

### Inbound Queue

The inbound queue receives messages coming from Ethereum. Its job is to verify
that a message was included in finalized Ethereum state, translate the result
into XCM, and route it to the intended destination parachain.

### Outbound Queue

The outbound queue handles XCM messages that need to leave Polkadot for
Ethereum. It sequences outbound messages, creates commitments for them, stores
data that relayers can query, and places commitment material into Bridge Hub
state so Ethereum-side verification can prove what happened.

### Asset Hub And Parachains

Asset Hub is a major destination for Snowbridge token transfers, but the model
is broader than one parachain. Bridge Hub can route verified XCM to parachains,
and parachains can send outbound XCM back toward Ethereum when their runtime
and bridge configuration support that flow.

## Ethereum Side

### Gateway Contracts

The gateway contracts are the main Ethereum entry point. They accept messages
bound for Polkadot, verify Polkadot-origin messages submitted by relayers, and
dispatch bridge actions such as token transfers or contract calls.

The gateway is deliberately central in the Ethereum contract architecture so
the bridge has one place to enforce verification, dispatch, fees, and message
format rules.

### Agent Contracts

Agent contracts represent Polkadot consensus systems or parachains on the
Ethereum side. They are used as execution and accounting proxies.

For example, an Ethereum user transferring an ERC-20 to a Polkadot parachain
does not simply send tokens to an arbitrary bridge address. The funds are held
through the agent that corresponds to the Polkadot destination. When a
Polkadot-origin message calls an Ethereum contract, the call can be dispatched
through the agent that represents the Polkadot origin.

### BEEFY Light Client

The BEEFY light client on Ethereum verifies Polkadot finality commitments. This
is how Ethereum can check that a Polkadot-origin outbound message was committed
by Polkadot rather than trusting a relayer.

BEEFY is important because Ethereum verification cost matters. A bridge that
requires too many expensive signature checks becomes impractical even if the
cryptography is sound. Snowbridge uses BEEFY so Ethereum can verify Polkadot
finality with an efficient protocol.

## Relayers

Relayers are off-chain services that watch both sides of the bridge and submit
messages or proofs to the opposite side. They do not decide validity.

There are several relay roles:

- Ethereum-to-Polkadot message delivery.
- Polkadot-to-Ethereum message delivery.
- BEEFY commitment and proof submission to Ethereum.
- Ethereum beacon update submission to Bridge Hub.

The design goal is permissionless transport. If one relayer disappears, another
relayer should be able to move the same valid message.

## Message Flow: Ethereum To Polkadot

```mermaid
sequenceDiagram
  participant User as Ethereum user
  participant Gateway as Ethereum gateway
  participant Relayer as Relayer
  participant BridgeHub as Bridge Hub
  participant Inbound as Inbound queue
  participant Dest as Destination parachain

  User->>Gateway: Submit outbound bridge action
  Gateway-->>Ethereum: Emit/store message commitment
  Relayer->>Gateway: Observe finalized Ethereum data
  Relayer->>BridgeHub: Submit message and proof
  BridgeHub->>BridgeHub: Verify Ethereum finality
  BridgeHub->>Inbound: Accept verified message
  Inbound->>Dest: Dispatch XCM
```

Key verification point: Bridge Hub must be able to prove that the Ethereum
message was part of finalized Ethereum state tracked by the beacon light
client.

## Message Flow: Polkadot To Ethereum

```mermaid
sequenceDiagram
  participant Para as Parachain
  participant BridgeHub as Bridge Hub
  participant Outbound as Outbound queue
  participant Relayer as Relayer
  participant Beefy as BEEFY client
  participant Gateway as Ethereum gateway

  Para->>BridgeHub: Send outbound XCM
  BridgeHub->>Outbound: Queue and sequence message
  Outbound-->>BridgeHub: Commit message root in Bridge Hub state
  Relayer->>Beefy: Submit Polkadot commitment proof
  Beefy->>Beefy: Verify Polkadot finality
  Relayer->>Gateway: Submit message delivery proof
  Gateway->>Gateway: Verify and dispatch
```

Key verification point: Ethereum must verify that the outbound message
commitment was finalized by Polkadot before the gateway dispatches it.

## Why XCM Matters

Snowbridge is not just a token bridge. It plugs into Polkadot's XCM model, so
Bridge Hub can translate verified cross-chain bridge messages into instructions
that parachains understand.

For learners, this means Snowbridge has two layers:

- bridge verification, which proves the message came from the other consensus
  system.
- XCM execution, which decides what that verified message does inside Polkadot.

Confusing these layers leads to bad architecture reviews. A message can be
validly bridged but still fail at the XCM execution layer because of routing,
fees, asset registration, or destination runtime rules.

## Security Properties

### What The System Tries To Avoid

- multisig custody over bridged assets.
- trusted relayers that can invent messages.
- opaque off-chain accounting.
- destination execution before source-chain finality.

### What The System Still Depends On

- correctness of the Ethereum and Polkadot light-client implementations.
- correctness of gateway and pallet verification logic.
- honest availability from at least one relayer for liveness.
- correct XCM configuration on destination parachains.
- sane fee and reward configuration so relayers are economically motivated.

## Developer Checklist

When reviewing a Snowbridge integration, ask:

- Which direction is the message moving?
- Which side is the verifier for that direction?
- What commitment is the relayer proving?
- What finality rule must be satisfied before execution?
- Which agent or parachain represents the destination?
- What fees are required for delivery?
- What XCM instruction is ultimately dispatched?
- What happens if delivery is delayed and a user retries?

## Glossary

| Term | Meaning |
| --- | --- |
| Bridge Hub | Polkadot system parachain that hosts bridge pallets and routes bridge XCM. |
| Gateway | Ethereum contract entry point for bridge verification and dispatch. |
| Agent | Ethereum proxy/accounting contract representing a Polkadot consensus system or parachain. |
| BEEFY | Polkadot finality gadget optimized for efficient bridge verification. |
| Relayer | Off-chain process that transports messages and proofs. |
| Inbound queue | Bridge Hub pallet for verified Ethereum-to-Polkadot messages. |
| Outbound queue | Bridge Hub pallet for Polkadot-to-Ethereum message commitments. |
| XCM | Polkadot's cross-consensus message format. |

## References

- [Snowbridge introduction](https://docs.snowbridge.network/)
- [Snowbridge components](https://docs.snowbridge.network/architecture/components)
- [Snowbridge relayers](https://docs.snowbridge.network/architecture/relayers)
- [Polkadot Bridge Hub documentation](https://docs.polkadot.com/polkadot-protocol/architecture/system-chains/bridge-hub/)
- [Polkadot Wiki: Snowbridge](https://wiki.polkadot.network/docs/learn-snowbridge)
- [Snowfork snowbridge repository](https://github.com/Snowfork/snowbridge)
