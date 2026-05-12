import { LightClientJsonRpc } from './light-client.js';

const connectButton = document.querySelector('#connect');
const disconnectButton = document.querySelector('#disconnect');
const subscribeButton = document.querySelector('#subscribe');
const statusEl = document.querySelector('#status');
const logEl = document.querySelector('#log');
const headsEl = document.querySelector('#heads');
const customForm = document.querySelector('#custom-rpc');
const methodInput = document.querySelector('#method');
const rpcButtons = Array.from(document.querySelectorAll('[data-rpc]'));
const customSubmit = customForm.querySelector('button');

const logEntries = [];
const client = new LightClientJsonRpc({
  onStatus: setStatus,
  onResponse: appendLog,
  onFinalizedHead: appendFinalizedHead,
});

connectButton.addEventListener('click', async () => {
  setStatus('Connecting...');
  connectButton.disabled = true;

  try {
    await client.connect();
    disconnectButton.disabled = false;
    subscribeButton.disabled = false;
    customSubmit.disabled = false;
    rpcButtons.forEach((button) => {
      button.disabled = false;
    });
  } catch (error) {
    setStatus(`Connection failed: ${error.message}`);
    connectButton.disabled = false;
  }
});

disconnectButton.addEventListener('click', async () => {
  await client.disconnect();
  connectButton.disabled = false;
  disconnectButton.disabled = true;
  subscribeButton.disabled = true;
  customSubmit.disabled = true;
  rpcButtons.forEach((button) => {
    button.disabled = true;
  });
});

subscribeButton.addEventListener('click', async () => {
  subscribeButton.disabled = true;

  try {
    await client.subscribeFinalizedHeads();
  } catch (error) {
    setStatus(`Subscription failed: ${error.message}`);
    subscribeButton.disabled = false;
  }
});

rpcButtons.forEach((button) => {
  button.addEventListener('click', () => {
    sendRpc(button.dataset.rpc);
  });
});

customForm.addEventListener('submit', (event) => {
  event.preventDefault();
  sendRpc(methodInput.value.trim());
});

async function sendRpc(method) {
  if (!method) {
    return;
  }

  setStatus(`Sending ${method}...`);

  try {
    const result = await client.request(method);
    setStatus(`${method} returned`);
    appendLog({ method, result });
  } catch (error) {
    setStatus(`${method} failed: ${error.message}`);
  }
}

function setStatus(message) {
  statusEl.textContent = message;
}

function appendLog(entry) {
  logEntries.unshift(entry);
  logEntries.splice(20);
  logEl.textContent = JSON.stringify(logEntries, null, 2);
}

function appendFinalizedHead(header) {
  const item = document.createElement('li');
  const blockNumber = Number.parseInt(header.number, 16);

  item.innerHTML = `
    <strong>#${Number.isNaN(blockNumber) ? header.number : blockNumber}</strong>
    <code>${header.hash ?? header.parentHash}</code>
  `;

  headsEl.prepend(item);

  while (headsEl.children.length > 8) {
    headsEl.lastElementChild.remove();
  }
}
