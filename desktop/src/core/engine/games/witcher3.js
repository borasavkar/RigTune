'use strict';
// The Witcher 3 (Remastered): menüdeki grafik ayarları. Oyun menüsünün tanımını kendi klasöründe düz metin olarak tutar:
// bin\config\r4game\user_config_matrix\pc\graphics.xml ve display.xml (her seçeneğin ayar dosyasına yazdığı değerlerle birlikte).
// Şu anki değerler bu tanımla çözülür; hiçbir sayının anlamı tahmin edilmez. Oyun ayar dosyasına yalnızca değişen değerleri yazar:
// bir seçenek, dosyada bulunan bütün değerleri tutuyorsa ve tutan tek seçenekse seçili sayılır, yoksa "okunamadı".
// Menü adları İngilizcedir (TechWiser'ın 1 Ekim 2026 tarihli ayar listesinden).
// Dayanaklar: TechSpot ölçümü (RX 9070 XT, 1440p: Ultra 118, RT Ultra 79, path tracing 34 FPS; son ikisi Balanced ölçekleyiciyle),
// Wccftech (RTX 4090, 1440p: çimen Medium, yansıma Low, HairWorks kapalı ve birkaç ayar daha 100 → 176 FPS).
const { build } = require('./build');

const ROWS = [
  ['rt', 'EnableRT', 'Ray Tracing'],
  ['rt', 'PTEnable', 'Path Tracing'],
  ['rt', 'RTGIPreset', 'Ray Traced Global Illumination'],
  ['rt', 'EnableRtRadiance', 'Ray Traced Reflections'],
  ['rt', 'Virtual_RTShadows', 'Ray Traced Shadows'],
  ['rt', 'RTAOEnabled', 'Ray Traced Ambient Occlusion'],
  ['graphics', 'Virtual_HairWorksLevel', 'NVIDIA HairWorks'],
  ['graphics', 'Virtual_DynamicResolutionScaling', 'Dynamic Resolution Scaling'],
  ['graphics', 'SSAOEnabled', 'Screen Space Ambient Occlusion'],
  ['graphics', 'Virtual_GTAOQuality', 'GTAO Quality'],
  ['graphics', 'Virtual_SSREnabled', 'Screen Space Reflections'],
  ['graphics', 'Virtual_CommunitySpawnLimit', 'Background Characters'],
  ['graphics', 'Virtual_ShadowsOptionVar', 'Shadow Quality'],
  ['graphics', 'ScreenShadows', 'Screen Space Shadows'],
  ['graphics', 'Virtual_TerrainOptionVar', 'Terrain Quality'],
  ['graphics', 'Virtual_WaterOptionVar', 'Water Quality'],
  ['graphics', 'Virtual_FoliageVisibility', 'Foliage Visibility Range'],
  ['graphics', 'Virtual_GrassOptionVar', 'Grass Density'],
  ['graphics', 'Virtual_TexturesOptionVar', 'Texture Quality'],
  ['graphics', 'Virtual_LevelOfDetailOptionVar', 'Detail Level'],
  ['post', 'SharpenStrength', 'Sharpening'],
  ['post', 'AllowMotionBlur', 'Motion Blur'],
  ['post', 'AllowBlur', 'Blur'],
  ['post', 'AllowBloom', 'Bloom'],
  ['post', 'AllowDOF', 'Depth of Field'],
  ['post', 'AllowChromaticAberration', 'Chromatic Aberration'],
  ['post', 'AllowVignette', 'Vignetting'],
  ['post', 'AllowShafts', 'Light Shafts'],
  ['post', 'AllowLensEffects', 'Camera Lens Effects'],
];
// Tanım dosyasındaki ad → menüdeki ad
const NAMES = { low: 'Low', medium: 'Medium', high: 'High', uber: 'Ultra', 'ultra+': 'Ultra+', panel_mainmenu_option_value_off: 'Off', panel_mainmenu_option_value_on: 'On',
  preset_value_low: 'Low', preset_value_high: 'High', dlss_perf: 'Performance', dlss_quality: 'Quality', dlss_balanced: 'Balanced', dlss_ultraperf: 'Ultra Performance',
  dlss_auto: 'Auto', option_nativeaa: 'Native AA', framerate_limit_unlimited: 0 };
const nameOf = d => (d in NAMES ? NAMES[d] : /^framerate_limit_(\d+)$/.test(d) ? +d.slice(16) : d);

// Tanım dosyası → [{ id, group, toggle, opts: [{ n, e: [[bölüm, anahtar, değer]] }] }]
function parseSchema(xml) {
  const out = [];
  const attr = (s, n) => (new RegExp(`\\b${n}="([^"]*)"`).exec(s) || [])[1];
  for (const m of xml.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<Var\b([^>]*?)(?:\/>|>([\s\S]*?)<\/Var>)/g)) {
    const opts = [...(m[2] || '').matchAll(/<Option\b([^>]*)>([\s\S]*?)<\/Option>/g)].map(o => ({ n: nameOf(attr(o[1], 'displayName')),
      e: [...o[2].matchAll(/<Entry\b([^>]*)\/>/g)].map(q => [attr(q[1], 'overrideGroup'), attr(q[1], 'varId'), attr(q[1], 'value')]) }));
    out.push({ id: attr(m[1], 'id'), group: attr(m[1], 'overrideGroup'), toggle: /^TOGGLE/.test(attr(m[1], 'displayType') || ''), opts });
  }
  return out;
}
const same = (a, b) => a === b || (a !== '' && b !== '' && !isNaN(a) && !isNaN(b) && +a === +b);

// Ayar dosyası (bölümlere ayrılmış) + tanım → { kimlik: menüdeki değer }; kesin olmayan değer yazılmaz.
function readAll(ini, schema) {
  const out = {};
  for (const v of schema) {
    if (v.opts.length) {
      const hit = v.opts.filter(o => { const have = o.e.filter(([g, k]) => ini[g] && ini[g][k] !== undefined); return have.length && have.every(([g, k, x]) => same(ini[g][k], x)); });
      if (hit.length === 1) out[v.id] = hit[0].n;
    } else if (v.toggle && v.group && ini[v.group]) {
      const x = ini[v.group][v.id];
      if (x === 'true' || x === 'false') out[v.id] = x === 'true' ? 'On' : 'Off';
    }
  }
  return out;
}

const HU = ['High', 'Ultra'], HUP = ['High', 'Ultra', 'Ultra+'];
function witcher3Settings(cfg, c, L) {
  const t = c.t, cur = (cfg && cfg.all) || null;
  const T = Math.max(0, Math.min(3, L + (c.goal === 'fps' ? 1 : c.goal === 'kalite' ? -1 : 0)));
  const rtOn = T <= 2 && (c.F.rt || 0) >= 2, rtHigh = rtOn && T <= 1 && (c.F.rt || 0) >= 3;
  const heavy = T >= 2;
  const bigTex = !c.vram || c.vram >= 12;
  const rt = (v, ok) => (rtOn ? ['soft', v, ok] : ['pref', 'Off']);
  const p = {
    EnableRT: rtOn ? ['soft', 'On', ['On']] : ['hard', 'Off', ['Off']],
    PTEnable: ['hard', 'Off', ['Off']],
    RTGIPreset: rtOn ? ['soft', rtHigh ? 'Quality' : 'Performance', rtHigh ? ['Quality'] : ['Performance']] : ['pref', 'Performance'],
    EnableRtRadiance: rt('On', ['On']),
    Virtual_RTShadows: rt(rtHigh ? 'Quality' : 'Performance', rtHigh ? ['Quality'] : ['Performance']),
    RTAOEnabled: rt(rtHigh ? 'On' : 'Off', [rtHigh ? 'On' : 'Off']),
    Virtual_HairWorksLevel: ['hard', 'Off', ['Off']],
    Virtual_DynamicResolutionScaling: ['pref', 'Off'],
    SSAOEnabled: ['soft', 'GTAO', ['GTAO']],
    Virtual_GTAOQuality: heavy ? ['soft', 'Medium–High', ['Medium', 'High']] : ['soft', 'High–Ultra', HU],
    Virtual_SSREnabled: rtOn ? ['pref', 'High'] : ['soft', heavy ? 'Low' : 'High', [heavy ? 'Low' : 'High']],
    Virtual_CommunitySpawnLimit: ['soft', heavy ? 'Medium–High' : 'High–Ultra', heavy ? ['Medium', 'High'] : HUP],
    Virtual_ShadowsOptionVar: rtOn ? ['pref', 'High'] : heavy ? ['hard', 'Medium–High', ['Medium', 'High']] : ['soft', 'High–Ultra', HU],
    ScreenShadows: ['soft', 'On', ['On']],
    Virtual_TerrainOptionVar: ['soft', 'High–Ultra', HU],
    Virtual_WaterOptionVar: ['soft', 'High–Ultra', HU],
    Virtual_FoliageVisibility: heavy ? ['hard', 'High', ['Medium', 'High']] : ['soft', 'High–Ultra', HU],
    Virtual_GrassOptionVar: heavy ? ['hard', 'Medium–High', ['Medium', 'High']] : ['soft', 'High–Ultra', HU],
    Virtual_TexturesOptionVar: bigTex ? ['soft', 'Ultra–Ultra+', ['Ultra', 'Ultra+']] : ['soft', 'High', ['High']],
    Virtual_LevelOfDetailOptionVar: heavy ? ['hard', 'High', ['Medium', 'High']] : ['soft', 'High–Ultra', HU],
    SharpenStrength: ['pref', 'Low'],
    AllowMotionBlur: ['pref', 'Off'],
    AllowBlur: ['pref', 'Off'],
    AllowBloom: ['pref', 'Off'],
    AllowDOF: ['pref', 'On'],
    AllowChromaticAberration: ['pref', 'Off'],
    AllowVignette: ['pref', 'Off'],
    AllowShafts: ['pref', 'On'],
    AllowLensEffects: ['pref', 'On'],
  };
  const why = { EnableRT: t(rtOn ? 'w3.why.EnableRT' : 'w3.why.rtOff'), ...(rtOn ? { Virtual_ShadowsOptionVar: t('w3.why.shadowRt'), Virtual_SSREnabled: t('w3.why.ssrRt') } : {}) };
  return { ...build({ game: 'witcher3', t, key: 'w3', rows: ROWS, plan: p, cur, why, groups: ['rt', 'graphics', 'post'] }), covers: ['preset', 'tex', 'rt'] };
}
module.exports = { witcher3Settings, parseSchema, readAll };
