'use strict';
// Baldur's Gate 3: oyunun menüsündeki bütün grafik ayarları ve bu sisteme göre önerileri.
// Ayar ve değer adları oyunun kendi dil dosyalarından (Localization\English.pak ve Turkish.pak, 20 Aralık 2026) alındı.
// Oyunun ayar dosyası (graphicSettings.lsx) yalnızca değiştirilen ayarları sayı olarak tutar; anlamları doğrulanmadığı için okunmaz.
// Dayanaklar: ComputerBase (2023-08, 4K, RX 7900 XTX: Ultra ile High arasında %2, High ile Medium arasında %21; 1440p'de 8 GB bellek
// Ultra'ya yeter), PC Games (2020, erken erişim, GTX 1660 Super: model kalitesi ve ortam emilimi yaklaşık %10, TAA %14, diğerleri %2–4),
// PCGamesN (2025 ayar listesi), Digital Trends (2023: alan derinliği pahalı, kalabalık eski işlemciyi yükler).
const { build } = require('./build');

const ROWS = [
  ['display', 'mode', 'Görüntü modu', 'Display Mode'],
  ['display', 'cap', 'Kare Hızı Limiti', 'Frame Rate Cap'],
  ['display', 'vsync', 'VSync', 'VSync'],
  ['display', 'triple', 'Üçlü tamponlama', 'Triple buffering'],
  ['quality', 'preset', 'Genel Ön Ayar', 'Overall Preset'],
  ['quality', 'model', 'Model kalitesi', 'Model Quality'],
  ['quality', 'detail', 'Mesafeyi Detaylandır', 'Detail Distance'],
  ['quality', 'instance', 'Anlık mesafe', 'Instance Distance'],
  ['quality', 'texture', 'Doku kalitesi', 'Texture Quality'],
  ['quality', 'filter', 'Doku filtreleme', 'Texture Filtering'],
  ['quality', 'anim', 'Animasyon LOD Detayı', 'Animation Level of Detail'],
  ['quality', 'hdd', 'Yavaş HDD Modu', 'Slow HDD Mode'],
  ['quality', 'crowds', 'Dinamik Kalabalık', 'Dynamic Crowds'],
  ['light', 'shadow', 'Gölge kalitesi', 'Shadow Quality'],
  ['light', 'cloud', 'Bulut Kalitesi', 'Cloud Quality'],
  ['light', 'fog', 'Sis Kalitesi', 'Fog Quality'],
  ['post', 'upscale', 'Ölçekleme Tipi', 'Upscaling Type'],
  ['post', 'upMode', 'Ölçekleme Modu', 'Upscaling Mode'],
  ['post', 'fidelity', 'FidelityFX Keskinliği', 'FidelityFX Sharpening'],
  ['post', 'cas', 'Kontrast Uyarlamalı Keskinleştirme (CAS)', 'Contrast Adaptive Sharpening (CAS)'],
  ['post', 'aa', 'Kenar Yumuşatma', 'Anti-Aliasing'],
  ['post', 'ao', 'Ortam emilimi', 'Ambient Occlusion'],
  ['post', 'dof', 'Alan derinliği', 'Depth of Field'],
  ['post', 'rays', 'Tanrı ışınları', 'God Rays'],
  ['post', 'bloom', 'Kamaşma', 'Bloom'],
  ['post', 'sss', 'Yüzey-altı dağıtma', 'Subsurface Scattering'],
];
const TR = { Low: 'Düşük', Medium: 'Orta', High: 'Yüksek', Off: 'Kapalı', On: 'Açık', Enabled: 'Etkin', Disabled: 'Devre Dışı', None: 'Yok', Circular: 'Dairesel',
  Fullscreen: 'Tam Ekran', 'Anisotropic x16': 'Anizotropik x16', Quality: 'Kalite' };

// L: oyunun bu sistemdeki yükü (0–3), need: ölçekleyici gerekiyor mu, pick: sürücü önerisi (FPS sınırı, RIS), hdd: oyun sabit diskte mi.
function bg3Settings(c, L, need, pick, hdd) {
  const t = c.t, tr = c.lang === 'tr';
  // "Yüksek FPS" hedefinde pahalı ayarlar bir kademe daha düşük seçilir, "kalite" hedefinde bir kademe yüksek.
  const T = Math.max(0, Math.min(3, L + (c.goal === 'fps' ? 1 : c.goal === 'kalite' ? -1 : 0)));
  const step = (...v) => v[T]; // [rahat, orta, zorlanıyor, çok ağır]
  const bigTex = !c.vram || c.vram >= 10 || (c.vram >= 8 && !c.is4k);
  const amdSharp = c.vendor === 'amd'; // Radeon Image Sharpening zaten önerilir; iki keskinleştirme üst üste binmesin
  const cap = pick.cap.cap;
  const p = {
    mode: ['pref', 'Fullscreen'],
    cap: ['pref', cap ? t('eng.v.fps', { n: cap }) : 'Disabled'],
    vsync: ['pref', c.vrr ? 'Disabled' : 'Enabled'],
    triple: ['pref', c.vrr ? 'Disabled' : 'Enabled'],
    preset: ['pref', step('Ultra', 'Ultra', 'High', 'Medium')],
    model: ['pref', step('High', 'High', 'High', 'Medium')],
    detail: ['pref', step('High', 'High', 'Medium', 'Low')],
    instance: ['pref', step('High', 'High', 'High', 'Medium')],
    texture: ['pref', bigTex ? 'Ultra' : 'High'],
    filter: ['pref', 'Anisotropic x16'],
    anim: ['pref', step('High', 'High', 'High', 'Medium')],
    hdd: ['pref', hdd ? 'On' : 'Off'],
    crowds: ['pref', 'Enabled'],
    shadow: ['pref', step('High', 'High', 'Medium', 'Medium')],
    cloud: ['pref', step('High', 'High', 'Medium', 'Low')],
    fog: ['pref', step('High', 'High', 'Medium', 'Low')],
    upscale: ['pref', need ? (c.vendor === 'nvidia' && c.F.dlss ? 'Nvidia DLSS' : 'AMD FSR 2.2') : 'None'],
    ...(need ? { upMode: ['pref', 'Quality'] } : {}),
    fidelity: ['pref', 'Off'],
    cas: ['pref', amdSharp ? 'Disabled' : 'Enabled'],
    aa: ['pref', 'TAA'],
    ao: ['pref', step('On', 'On', 'On', 'Off')],
    dof: ['pref', step('Circular', 'Circular', 'None', 'None')],
    rays: ['pref', step('Enabled', 'Enabled', 'Enabled', 'Disabled')],
    bloom: ['pref', 'Enabled'],
    sss: ['pref', step('Enabled', 'Enabled', 'Enabled', 'Disabled')],
  };
  const why = {
    cap: cap ? t('bg3.why.cap', { hz: c.hz }) : t('bg3.why.capNone'),
    vsync: t(c.vrr ? 'bg3.why.vsync' : 'bg3.why.vsyncNoVrr'),
    preset: t(T <= 1 ? 'bg3.why.presetHigh' : 'bg3.why.presetLow'),
    texture: t(bigTex ? 'bg3.why.texture' : 'bg3.why.textureLow', { v: c.vram || '?' }),
    hdd: t(hdd ? 'bg3.why.hddOn' : 'bg3.why.hdd'),
    upscale: t(need ? 'bg3.why.upscaleOn' : 'bg3.why.upscale'),
    cas: t(amdSharp ? 'bg3.why.casRis' : 'bg3.why.cas'),
  };
  const rows = ROWS.map(([g, id, kTr, kEn]) => [g, id, tr ? kTr : kEn, kEn]);
  return { ...build({ game: 'bg3', t, key: 'bg3', rows, plan: p, cur: null, why, label: v => (tr && TR[v]) || v, groups: ['display', 'quality', 'light', 'post'] }),
    // Genel oyun içi listede aynı işi gören satırlar gösterilmez (BG3'te ışın izleme ve kare üretimi yok).
    covers: ['display', 'preset', 'tex', 'rt', 'up', 'fg', 'vsync', 'fpsCap'] };
}
module.exports = { bg3Settings };
