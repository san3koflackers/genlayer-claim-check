import { createClient } from 'genlayer-js';
import { testnetBradbury } from 'genlayer-js/chains';

const CONTRACT = '0x26A9710bd0154d08D5d14003622436396B6AC631';
const EXPLORER = 'https://explorer-bradbury.genlayer.com';

const readClient = createClient({ chain: testnetBradbury });
let account = null;
let writeClient = null;

const $ = (id) => document.getElementById(id);
const link = $('contractLink');
link.textContent = CONTRACT;
link.href = `${EXPLORER}/address/${CONTRACT}`;

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function read(functionName, args = []) {
  return readClient.readContract({ address: CONTRACT, functionName, args });
}

async function loadStats() {
  try {
    const raw = String(await read('get_stats'));
    const parts = Object.fromEntries(raw.split('|').map((p) => p.split('=')));
    $('stats').innerHTML = [
      ['Claims', parts.claims], ['Resolutions', parts.resolutions],
      ['Final', parts.final], ['Paused', parts.paused],
    ].map(([k, v]) => `<div class="stat"><span>${esc(k)}</span><strong>${esc(v ?? '?')}</strong></div>`).join('');
  } catch (e) {
    $('stats').textContent = `Read failed: ${e.message}`;
  }
}

async function loadClaim(id) {
  const out = $('claimOut');
  const ev = $('evidenceOut');
  out.textContent = 'Reading claim from contract…';
  ev.innerHTML = '';
  try {
    const raw = String(await read('get_claim', [Number(id)]));
    const [status, verdict, confidence, evidence, round, submitter, ...rest] = raw.split('|');
    out.classList.remove('muted');
    out.innerHTML = `<strong>Claim #${esc(id)}</strong> — ${esc(status)} · verdict <strong>${esc(verdict)}</strong> · confidence ${esc(confidence)}<br>` +
      `${esc(evidence)} · ${esc(round)} · ${esc(submitter)}<br><em>${esc(rest.join('|'))}</em>`;
    const count = Number(String(evidence).split('=')[1] || 0);
    if (count > 0) {
      const items = [];
      for (let i = 0; i < count; i++) {
        const entry = String(await read('get_evidence', [Number(id), i]));
        const [url, note, contributor] = entry.split('|');
        items.push(`<li><a href="${esc(url)}" target="_blank" rel="noreferrer">${esc(url)}</a> — ${esc(note || '')} <span class="muted">(${esc(contributor || '')})</span></li>`);
      }
      ev.innerHTML = `<h3>Evidence</h3><ul>${items.join('')}</ul>`;
    }
  } catch (e) {
    out.textContent = `Read failed: ${e.message}`;
  }
}

async function connect() {
  if (!window.ethereum) throw new Error('No EVM wallet found. Install MetaMask or another browser wallet.');
  const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
  account = accounts[0];
  writeClient = createClient({ chain: testnetBradbury, account, provider: window.ethereum });
  await writeClient.connect('testnetBradbury');
  $('wallet').textContent = `Connected: ${account} on GenLayer Bradbury (4221)`;
  $('connect').textContent = 'Wallet connected';
}

async function sendTx(label, functionName, args) {
  const out = $('txOut');
  out.classList.remove('muted');
  try {
    if (!writeClient) await connect();
    out.textContent = `${label}: waiting for wallet signature…`;
    const fees = await writeClient.estimateTransactionFees().catch(() => undefined);
    const hash = await writeClient.writeContract({ address: CONTRACT, functionName, args, value: 0n, ...(fees ? { fees } : {}) });
    out.innerHTML = `${esc(label)} sent: <a href="${EXPLORER}/tx/${hash}" target="_blank" rel="noreferrer">${esc(hash)}</a><br>Status: pending…`;
    for (let i = 0; i < 90; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      try {
        const tx = await readClient.getTransaction({ hash });
        const status = String(tx.statusName || tx.status || 'pending');
        out.innerHTML = `${esc(label)}: <a href="${EXPLORER}/tx/${hash}" target="_blank" rel="noreferrer">${esc(hash)}</a><br>Status: <strong>${esc(status)}</strong>${tx.resultName ? ` · ${esc(tx.resultName)}` : ''}`;
        if (['ACCEPTED', 'FINALIZED'].includes(status.toUpperCase())) {
          await loadStats();
          return hash;
        }
        if (/UNDETERMINED|CANCELED|FAILED/i.test(status)) throw new Error(`Transaction ended as ${status}`);
      } catch (e) {
        if (/UNDETERMINED|CANCELED|FAILED/.test(e.message)) throw e;
      }
    }
    out.innerHTML += '<br>Still pending after polling window; check the explorer link.';
    return hash;
  } catch (e) {
    out.textContent = `${label} failed: ${e.message}`;
    throw e;
  }
}

$('connect').addEventListener('click', () => connect().catch((e) => { $('wallet').textContent = `Connect failed: ${e.message}`; }));
$('refreshStats').addEventListener('click', loadStats);
$('lookupForm').addEventListener('submit', (e) => { e.preventDefault(); loadClaim($('lookupId').value); });
$('submitForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  await sendTx('submit_claim', 'submit_claim', [$('claimText').value.trim()]).catch(() => {});
});
$('evidenceForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  await sendTx('add_evidence', 'add_evidence', [Number($('evidenceClaimId').value), $('evidenceUrl').value.trim(), $('evidenceNote').value.trim()]).catch(() => {});
});
$('resolveForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('resolveClaimId').value;
  await sendTx('resolve_claim', 'resolve_claim', [Number(id)]).then(() => loadClaim(id)).catch(() => {});
});
$('appealForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  await sendTx('appeal_claim', 'appeal_claim', [Number($('appealClaimId').value), $('appealReason').value.trim()]).catch(() => {});
});

loadStats();
loadClaim(0);
