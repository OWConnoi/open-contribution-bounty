import { WellKnownChain, createScClient } from '@substrate/connect';

const REQUEST_TIMEOUT_MS = 20_000;

export class LightClientJsonRpc {
  constructor({ onStatus, onResponse, onFinalizedHead } = {}) {
    this.client = undefined;
    this.chain = undefined;
    this.nextId = 0;
    this.pending = new Map();
    this.onStatus = onStatus ?? (() => {});
    this.onResponse = onResponse ?? (() => {});
    this.onFinalizedHead = onFinalizedHead ?? (() => {});
  }

  async connect(chain = WellKnownChain.westend2) {
    if (this.chain) {
      return;
    }

    this.onStatus('Starting embedded light client...');
    this.client = createScClient({ forceEmbeddedNode: true });

    this.chain = await this.client.addWellKnownChain(chain, (response) => {
      this.handleJsonRpcResponse(response);
    });

    this.onStatus('Connected to Westend through the light client');
  }

  async disconnect() {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timeout);
      pending.reject(new Error('Light client disconnected'));
    }

    this.pending.clear();
    this.chain?.remove?.();
    await this.client?.terminate?.();
    this.chain = undefined;
    this.client = undefined;
    this.onStatus('Disconnected');
  }

  request(method, params = []) {
    if (!this.chain) {
      throw new Error('Connect the light client before sending requests');
    }

    const id = String(++this.nextId);
    const payload = {
      jsonrpc: '2.0',
      id,
      method,
      params,
    };

    const promise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Timed out waiting for ${method}`));
      }, REQUEST_TIMEOUT_MS);

      this.pending.set(id, { resolve, reject, timeout });
    });

    this.chain.sendJsonRpc(JSON.stringify(payload));
    return promise;
  }

  async subscribeFinalizedHeads() {
    const subscriptionId = await this.request('chain_subscribeFinalizedHeads');
    this.onStatus(`Subscribed to finalized heads: ${subscriptionId}`);
    return subscriptionId;
  }

  handleJsonRpcResponse(rawResponse) {
    let response;

    try {
      response = JSON.parse(rawResponse);
    } catch (error) {
      this.onResponse({ parseError: String(error), rawResponse });
      return;
    }

    this.onResponse(response);

    if (response.id && this.pending.has(String(response.id))) {
      const pending = this.pending.get(String(response.id));
      clearTimeout(pending.timeout);
      this.pending.delete(String(response.id));

      if (response.error) {
        pending.reject(new Error(response.error.message ?? 'JSON-RPC error'));
      } else {
        pending.resolve(response.result);
      }
      return;
    }

    if (response.method === 'chain_finalizedHead' && response.params?.result) {
      this.onFinalizedHead(response.params.result);
    }
  }
}
