# Snowbridge Architecture Review Checklist

Use this checklist after reading the architecture breakdown.

## Component Identification

- Can you name the main Ethereum-side contract component?
- Can you name the Bridge Hub pallets involved in inbound and outbound
  delivery?
- Can you explain what an agent contract represents?
- Can you explain why Asset Hub appears in many token-transfer examples?

## Directional Reasoning

For an Ethereum-to-Polkadot transfer:

- What happens on Ethereum first?
- What proof does the relayer submit?
- Which Polkadot-side component verifies the proof?
- Where does XCM dispatch happen?

For a Polkadot-to-Ethereum transfer:

- Where is the outbound message queued?
- What commitment is placed in Bridge Hub state?
- Which Ethereum-side component verifies Polkadot finality?
- Which contract dispatches the final Ethereum action?

## Trust Boundary Checks

- What can a relayer do?
- What can a relayer not do?
- Which component verifies Ethereum finality?
- Which component verifies Polkadot finality?
- What liveness assumption remains even in a trustless bridge?

## Failure Mode Discussion

- A relayer goes offline after a user submits a message.
- A destination parachain rejects the routed XCM.
- Ethereum gas rises sharply during a busy period.
- The bridge proof is valid, but the destination asset is not registered.
- A user sends through Snowbridge and expects the asset to be interchangeable
  with the same asset from another bridge.

## Short Answer Prompts

1. Why is Snowbridge usually described as trustless?
2. Why are light clients more important than relayer identity?
3. Why is BEEFY useful for Ethereum-side verification?
4. Why does Bridge Hub need XCM integration?
5. Why can a valid bridge message still fail at execution time?
