'use strict';
// Oyuna özel ayar listelerinin ortak kurucusu (bg3, witcher3, common). Öneri türleri rdr2.js ile aynı:
//   hard: değer uygun değilse "değiştir" · soft: uygunsa "doğru", değilse yalnızca bilgi · pref: karşılaştırılmaz.
// rows: [grup, kimlik, ad, (varsa) oyunun İngilizce menü adı]; plan: { kimlik: [tür, öneri, uygun değerler] }; plan'da olmayan satır atlanır.
// cur null ise oyunun ayar dosyası okunmuyordur: satırlar yalnızca öneri olarak gösterilir.
function build({ game, t, key, rows, plan, cur, label, why, groups }) {
  const L = label || (v => v);
  const items = [];
  for (const [group, id, k, alt] of rows) {
    const p = plan[id];
    if (!p) continue;
    const [kind, v, okSet] = p;
    const now = cur ? cur[id] : undefined;
    let state = 'na';
    if (cur && kind !== 'pref') {
      if (now === undefined) state = kind === 'hard' ? 'unknown' : 'na';
      else if (okSet.includes(now)) state = 'ok';
      else if (kind === 'hard') state = 'change';
    }
    items.push({ id, group, k, alt: alt && alt !== k ? alt : undefined, v: L(v), c: state === 'change' ? 'warn' : kind === 'pref' ? 'set' : 'on',
      why: (why && why[id]) || t(`${key}.why.${id}`), cur: now === undefined ? null : L(now), state });
  }
  const n = s => items.filter(i => i.state === s).length;
  return { game, title: t(`${key}.title`), lead: t(`${key}.lead`), groups: groups.map(g => [t(`${key}.groups.${g}`), items.filter(i => i.group === g)]), items, change: n('change'), ok: n('ok'), unknown: n('unknown') };
}
module.exports = { build };
