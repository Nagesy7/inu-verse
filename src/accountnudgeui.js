import { dismissNudge, shouldNudge } from './accountnudge.js';

const CSS = `#acct-nudge{position:fixed;z-index:6;left:50%;top:calc(var(--iv-hud-extent,64px) + 8px);transform:translateX(-50%);width:min(280px,calc(100vw - 24px));background:#121a36;color:#f6e7b8;border:3px solid #d4a640;box-shadow:0 0 0 2px #0c1022;padding:8px;font:11px/1.35 Silkscreen,monospace;pointer-events:auto}
#acct-nudge[hidden]{display:none!important}
#acct-nudge p{margin:4px 0}
#acct-nudge .row{display:flex;gap:6px}
#acct-nudge button{min-width:44px;min-height:44px;font:inherit}
@media (orientation:landscape) and (max-height:520px){#acct-nudge{top:calc(var(--iv-hud-extent,52px) + 6px);width:min(240px,46vw)}}`;

export function mountAccountNudge(doc, hooks) {
  if (!doc?.body) return { sync() {} };
  if (!doc.getElementById('acct-nudge-css')) {
    const st = doc.createElement('style'); st.id = 'acct-nudge-css'; st.textContent = CSS; doc.head.appendChild(st);
  }
  let card = doc.getElementById('acct-nudge');
  if (!card) {
    card = doc.createElement('div');
    card.id = 'acct-nudge';
    card.hidden = true;
    card.innerHTML = '<b>Save this pup</b><p>Keep your home and Bones with the sign-in you already use. You can dismiss this. Play is never blocked, and a seed phrase is never asked for.</p><div class="row"><button type="button" id="acct-save">Sign in</button><button type="button" id="acct-later">Not now</button></div>';
    doc.body.appendChild(card);
    card.querySelector('#acct-save').onclick = () => { hooks.signIn?.(); sync(); };
    card.querySelector('#acct-later').onclick = () => { const s = hooks.state(); if (s) dismissNudge(s); hooks.persist?.(); sync(); };
  }
  function sync() {
    const s = hooks.state();
    card.hidden = !shouldNudge(s, !!hooks.signedIn?.());
  }
  return { sync };
}
