// Spielstand zusätzlich privat auf claude.ai sichern, wenn das Spiel dort läuft. Sonst passiert hier nichts.
import { S, onSave } from './save.js';
export async function cloud(apply) {
  if (!window.claude?.use) return; try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const doc = db.doc(`data/users/${id}/kraut`); let snap = null; for (let i = 0; i < 3 && !snap; i++) { const s = await doc.get(); if (!s.metadata?.fromCache) snap = s; else await new Promise(r => setTimeout(r, 2500)); } if (!snap) return;
    let last = 0; if (snap.exists) { const d = snap.data(); last = +d.t || 0; let o = null; try { o = JSON.parse(d.j); } catch { } if (o && o.v === 1 && o.cards && last > S.t + 3000 || o && o.v === 1 && o.cards && !S.tut) if ((o.st?.played || 0) >= (S.st.played || 0)) apply(o); }
    let busy = false, dirty = false, timer; const push = async () => { if (busy) { dirty = true; return; } busy = true; try { await doc.set({ j: JSON.stringify({ ...S, rep: [] }), t: S.t }); } catch { } busy = false; if (dirty) { dirty = false; later(); } }, later = () => { clearTimeout(timer); timer = setTimeout(push, 8000); }; onSave(later); document.addEventListener('visibilitychange', () => document.hidden && push());
  } catch { }
}
