import { start } from 'smoldot';

export async function createRawSmoldotRpc(chainSpec, onResponse = () => {}) {
  const client = start();
  const chain = await client.addChain({ chainSpec });
  let nextId = 0;
  let listening = true;

  async function pumpResponses() {
    while (listening) {
      try {
        onResponse(JSON.parse(await chain.nextJsonRpcResponse()));
      } catch (error) {
        if (listening) {
          onResponse({ error: String(error) });
        }
      }
    }
  }

  pumpResponses();

  return {
    request(method, params = []) {
      const payload = {
        jsonrpc: '2.0',
        id: String(++nextId),
        method,
        params,
      };

      chain.sendJsonRpc(JSON.stringify(payload));
      return payload.id;
    },
    async stop() {
      listening = false;
      chain.remove();
      await client.terminate();
    },
  };
}
