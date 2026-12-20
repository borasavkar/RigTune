'use strict';
// Kendi listesi olmayan oyunlar için: çoğu oyunun menüsünde bulunan grafik ayarlarının bu sistemdeki yüke göre önerisi.
// Genel kuraldır, oyuna özel ölçüm değildir; bu, listenin başında kullanıcıya yazılır.
const { build } = require('./build');
const IDS = [['heavy', ['shadow', 'volumetric', 'reflection', 'gi', 'ao']], ['mid', ['distance', 'foliage', 'effects', 'crowd']], ['light', ['aniso', 'aa', 'blur', 'grain']]];

function commonSettings(g, c, L, need) {
  const t = c.t;
  const rk = g.t === 'rek';
  const T = rk ? 3 : Math.max(0, Math.min(3, L + (c.goal === 'fps' ? 1 : c.goal === 'kalite' ? -1 : 0)));
  const V = i => t('common.v')[i]; // düşük, orta, yüksek, en yüksek
  const step = (...v) => ['pref', V(v[T])];
  const p = {
    shadow: rk ? ['pref', t('common.lowMed')] : step(3, 2, 1, 1), volumetric: step(2, 2, 1, 0), reflection: step(3, 2, 1, 0), gi: step(3, 2, 1, 0), ao: step(3, 2, 2, rk ? 0 : 1),
    distance: rk ? ['pref', V(2)] : step(3, 2, 2, 1), foliage: step(3, 2, 2, rk ? 0 : 1), effects: step(3, 2, 2, rk ? 0 : 1), crowd: step(2, 2, 2, 1),
    aniso: ['pref', '16x'], aa: ['pref', need ? t('common.aaUp') : 'TAA'], blur: ['pref', t('eng.v.off')], grain: ['pref', t('eng.v.off')],
  };
  const rows = IDS.flatMap(([grp, ids]) => ids.map(id => [grp, id, t('common.k.' + id)]));
  const why = rk ? { shadow: t('common.why.shadowRk'), distance: t('common.why.distanceRk') } : {};
  return build({ game: 'common', t, key: 'common', rows, plan: p, cur: null, why, groups: ['heavy', 'mid', 'light'] });
}
module.exports = { commonSettings };
