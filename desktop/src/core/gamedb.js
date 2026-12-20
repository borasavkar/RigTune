'use strict';
// Oyun veritabanı. Adrenalin Ayar Rehberi'ndeki (index.html) G dizisinden taşındı ve genişletildi.
// Alanlar (eski alanlar korunuyor):
//  n ad · t tür (rek rekabetçi, koop online ko-op, aks tek oyunculu, yar yarış/spor, haf hafif/strateji)
//  y 1440p yüksek ayarda RX 9070 XT sınıfı kartta GPU yükü (1 hafif … 4 çok ağır/RT)
//  f FSR: fsr4 | fsr31 | fsr31n (FSR 3.1 ama AMD'nin yükseltme listesinde değil) | fsr3 | fsr2 | fsr1 | yok
//  fg oyun içi FSR kare üretimi · al Anti-Lag 2 · c60 60 FPS kilidi · ac hile koruması
//  rt ışın izleme: 0 oyunda yok (satır gösterilmez) · 1 var · 'pt' path tracing de var · 'zorunlu' kapatılamaz
//  no genel not · noAmd yalnızca AMD kartlarda gösterilen not
//  en: { no, noAmd, tips } İngilizce karşılıklar. Türkçe not eklenir ya da değişirse bunu da güncelle (test/run.js eksikleri yakalar).
// Yeni alanlar: ids {steam}, dl DLSS · dfg DLSS kare üretimi · rr DLSS Ray Reconstruction · rx Reflex · xs XeSS · tips oyun içi ipuçları · aka diğer adlar
//  ow açık dünya (HDD'de yüklüyse not verilir) · cpu işlemciye bağlı oyun: 1 evet, 0 hayır; boşsa türden (haf) ve motordan çıkarılır
// Kaynaklar (20 Aralık 2026'da karşılaştırıldı): f, fg ve al AMD'nin "Supported Games" sayfası (yerleşik FSR 4 → fsr4, yıldızlı → fsr31;
// sayfada "FSR Frame Generation 4" yazmayan oyundaki fg eski kayıttır); dl, dfg, rr ve rt NVIDIA'nın RTX oyun listesi (ışın izleme işareti yoksa ya da oyun listede değilse rt: 0); sürücü
// notları AMD sürüm notları. y (yük) tahmindir.
// Bilinmeyen alan boş bırakılır; o zaman oyun klasöründeki dosyalardan çıkan bilgi kullanılır.
const { norm, normLoose } = require('./util');

const G = [
  { n: 'Counter-Strike 2', ids: { steam: '730' }, t: 'rek', y: 1, f: 'fsr1', al: 1, rx: 1, ac: 'VAC', rt: 0, no: "Oyundaki FSR 1'i kapalı tut; native çözünürlük daha net.", noAmd: "Anti-Lag 2 oyun tarafından destekleniyor; Adrenalin'de Anti-Lag açıkken CS2 AL2 kullanır.", en: { no: 'Keep the in-game FSR 1 off; native resolution is sharper.', noAmd: 'Anti-Lag 2 is supported by the game; with Anti-Lag on in Adrenalin, CS2 uses AL2.' } },
  { n: 'Valorant', t: 'rek', y: 1, f: 'yok', rx: 1, ac: 'Vanguard', rt: 0, al: 1 },
  { n: 'League of Legends', t: 'rek', y: 1, f: 'yok', ac: 'Vanguard', rt: 0, no: 'Kart neredeyse boşta çalışır; tearing istemiyorsan FPS sınırı koymak gücü ve ısıyı ciddi düşürür.', en: { no: 'The card runs almost idle; if you do not want tearing, setting an FPS limit cuts power and heat considerably.' } },
  { n: 'Dota 2', ids: { steam: '570' }, t: 'rek', y: 1, f: 'fsr1', ac: 'VAC', rt: 0, al: 1 },
  { n: 'Apex Legends', ids: { steam: '1172470' }, t: 'rek', y: 2, f: 'yok', rx: 1, ac: 'EAC', rt: 0, al: 1, noAmd: "Adrenalin 26.8.1'de RX 9070 XT'de çökme raporlandı; 26.9.1'de düzeltildi. 26.9.1 veya üstünü kullan.", en: { noAmd: 'A crash was reported on the RX 9070 XT with Adrenalin 26.8.1; it was fixed in 26.9.1. Use 26.9.1 or newer.' } },
  { n: 'Fortnite', t: 'rek', y: 2, f: 'yok', dl: 1, rx: 1, ac: 'EAC + BattlEye', rt: 1, no: "Fortnite'ın kendi TSR ölçekleyicisi var. Rekabetçi modda Performance render modu daha yüksek FPS verir.", noAmd: 'Oyunda FSR 4 desteği yok.', en: { no: 'Fortnite has its own TSR upscaler. In competitive play the Performance rendering mode gives higher FPS.', noAmd: 'The game has no FSR 4 support.' } },
  { n: 'Overwatch 2', ids: { steam: '2357570' }, t: 'rek', y: 1, f: 'fsr4', rx: 1, ac: 'Blizzard', rt: 0, dl: 1 },
  { n: 'Rainbow Six Siege X', ids: { steam: '359550' }, aka: ['Tom Clancys Rainbow Six Siege'], t: 'rek', y: 1, f: 'fsr2', ac: 'BattlEye', rt: 0, dl: 1 },
  { n: 'PUBG: Battlegrounds', ids: { steam: '578080' }, t: 'rek', y: 2, f: 'fsr4', ac: 'BattlEye', rt: 0, dl: 1 },
  { n: 'Rocket League', ids: { steam: '252950' }, t: 'rek', y: 1, f: 'yok', ac: 'EAC', rt: 0 },
  { n: 'Marvel Rivals', ids: { steam: '2767030' }, t: 'rek', y: 2, f: 'fsr31', ac: 'NetEase', rt: 0, fg: 1, al: 1, dl: 1, dfg: 1 },
  { n: 'Call of Duty: Black Ops 6 / Warzone', aka: ['Call of Duty'], t: 'rek', y: 2, f: 'fsr31', ac: 'Ricochet', rt: 0, al: 1, dl: 1, dfg: 1 },
  { n: 'Battlefield 6', t: 'rek', y: 2, f: 'fsr4', ac: 'Javelin', rt: 0, fg: 1, al: 1, dl: 1, dfg: 1 },
  { n: 'Escape from Tarkov', ids: { steam: '3932890' }, t: 'rek', y: 3, f: 'fsr2', ac: 'BattlEye', rt: 0, dl: 1, no: 'CPU ve bellek darboğazı yüksek; GPU ayarından çok harita ve RAM etkiler.', en: { no: 'Heavily CPU- and memory-bound; the map and RAM matter more than GPU settings.' } },
  { n: 'Helldivers 2', ids: { steam: '553850' }, t: 'koop', y: 2, f: 'fsr4', ac: 'GameGuard', rt: 0, al: 1, dl: 1 },
  { n: 'Cyberpunk 2077', ids: { steam: '1091500' }, t: 'aks', y: 4, ow: 1, f: 'fsr4', fg: 1, dl: 1, dfg: 1, rx: 1, rt: 'pt', al: 1, rr: 1, no: 'Path tracing (Overdrive) en ağır ayar; çoğu kartta RT Ultra daha dengeli.', noAmd: 'Path tracing RDNA 4\'te bile çok ağır. FSR 4 Kalite modunda net fark yaratır. 26.12.1, ikinci ekranda video açıkken görülen çökmeyi düzeltti.', tips: ['Path tracing (Overdrive) ve Psycho ekran yansımaları en çok FPS yiyen ayarlar.'], en: { no: 'Path tracing (Overdrive) is the heaviest setting; RT Ultra is more balanced on most cards.', noAmd: 'Path tracing is very heavy even on RDNA 4. FSR 4 makes a clear difference in Quality mode. 26.12.1 fixed the crash seen with a video playing on a second display.', tips: ['Path tracing (Overdrive) and Psycho screen space reflections are the settings that cost the most FPS.'] } },
  { n: 'Alan Wake 2', t: 'aks', y: 4, f: 'fsr4', dl: 1, dfg: 1, rx: 1, rt: 'pt', fg: 1, rr: 1, no: 'Path tracing kapalı, RT düşük/orta önerilir.', en: { no: 'Path tracing off, RT low/medium recommended.' } },
  { n: 'Black Myth: Wukong', ids: { steam: '2358720' }, t: 'aks', y: 4, f: 'fsr31', fg: 1, dl: 1, dfg: 1, rx: 1, rt: 'pt' },
  { n: 'Monster Hunter Wilds', ids: { steam: '2246340' }, t: 'aks', y: 3, ow: 1, f: 'fsr4', fg: 1, dl: 1, dfg: 1, rt: 1, no: 'CPU yükü yüksek. Yüksek çözünürlüklü doku paketi bol VRAM ister; 16 GB kartta rahat çalışır.', en: { no: 'High CPU load. The high-resolution texture pack needs plenty of VRAM; it runs comfortably on a 16 GB card.' } },
  { n: 'Kingdom Come: Deliverance II', ids: { steam: '1771300' }, t: 'aks', y: 3, ow: 1, f: 'fsr4', dl: 1, rt: 0 },
  { n: "Assassin's Creed Shadows", ids: { steam: '3159330' }, t: 'aks', y: 4, ow: 1, f: 'fsr31', fg: 1, dl: 1, dfg: 1, rt: 1 },
  { n: 'Ghost of Tsushima', ids: { steam: '2215430' }, t: 'aks', y: 2, ow: 1, f: 'fsr31', fg: 1, al: 1, dl: 1, dfg: 1, rx: 1, rt: 0 },
  { n: 'God of War Ragnarök', ids: { steam: '2322010' }, t: 'aks', y: 3, f: 'fsr31', fg: 1, dl: 1, dfg: 1, rx: 1, rt: 0 },
  { n: "Marvel's Spider-Man 2", ids: { steam: '2651280' }, t: 'aks', y: 4, ow: 1, f: 'fsr31', fg: 1, dl: 1, dfg: 1, rx: 1, rt: 1, rr: 1 },
  { n: 'Ratchet & Clank: Rift Apart', ids: { steam: '1895880' }, t: 'aks', y: 3, f: 'fsr31', fg: 1, dl: 1, dfg: 1, rx: 1, rt: 1 },
  { n: 'Horizon Zero Dawn Remastered', ids: { steam: '2561580' }, t: 'aks', y: 2, ow: 1, f: 'fsr31', fg: 1, dl: 1, dfg: 1, rt: 0, al: 1 },
  { n: 'S.T.A.L.K.E.R. 2', ids: { steam: '1643320' }, aka: ['STALKER 2 Heart of Chornobyl'], t: 'aks', y: 4, ow: 1, f: 'fsr31', fg: 1, dl: 1, dfg: 1, rx: 1, rt: 0, no: 'Unreal Engine 5 takılmaları sürücüyle çözülmez; shader derlemesi bitene kadar ilk dakikalar dalgalı olur.', en: { no: 'Unreal Engine 5 stutter is not fixed by the driver; the first minutes are uneven until shader compilation finishes.' } },
  { n: 'Crimson Desert', ids: { steam: '3321460' }, t: 'aks', y: 4, ow: 1, f: 'fsr4', fg: 1, rt: 1, al: 1, dl: 1, dfg: 1, rr: 1, noAmd: 'FSR Redstone (ışın yeniden üretimi dahil) oyunda yerleşik; ayarları oyun menüsünden yap.', en: { noAmd: 'FSR Redstone (including ray regeneration) is built into the game; make the settings in the game menu.' } },
  { n: 'Hogwarts Legacy', ids: { steam: '990080' }, t: 'aks', y: 3, ow: 1, f: 'fsr31', dl: 1, dfg: 1, rx: 1, rt: 1, fg: 1, al: 1, rr: 1 },
  { n: "Baldur's Gate 3", ids: { steam: '1086940' }, t: 'aks', y: 2, f: 'fsr2', dl: 1, rt: 0 },
  { n: 'Elden Ring / Nightreign', ids: { steam: '1245620' }, aka: ['Elden Ring', 'Elden Ring Nightreign'], t: 'aks', y: 2, ow: 1, f: 'yok', c60: 1, ac: 'EAC', rt: 1, no: 'Motor 60 FPS ile kilitli.', noAmd: 'AFMF sürücü seviyesinde çalışır, oyuna müdahale etmez; 120 FPS görüntü elde edersin.', en: { no: 'The engine is locked to 60 FPS.', noAmd: 'AFMF works at driver level and does not interfere with the game; you get a 120 FPS output.' } },
  { n: 'Red Dead Redemption 2', ids: { steam: '1174180' }, t: 'aks', y: 3, ow: 1, f: 'fsr2', dl: 1, rx: 1, rt: 0, no: 'Vulkan API genelde DX12\'den daha stabil kare süresi verir.', noAmd: 'Oyun FSR 2 kullanıyor; Adrenalin bunu FSR 4\'e yükseltemez.', tips: ['Hacimsel aydınlatma (volumetrik) ve MSAA en çok FPS yiyen ayarlar; MSAA yerine TAA kullan.'], en: { no: 'The Vulkan API usually gives more stable frame times than DX12.', noAmd: 'The game uses FSR 2; Adrenalin cannot upgrade it to FSR 4.', tips: ['Volumetric lighting and MSAA are the settings that cost the most FPS; use TAA instead of MSAA.'] } },
  { n: 'The Witcher 3: Wild Hunt — Remastered', ids: { steam: '292030' }, aka: ['The Witcher 3 Wild Hunt'], t: 'aks', y: 3, ow: 1, f: 'fsr4', fg: 1, al: 1, rt: 'pt', dl: 1, dfg: 1, rr: 1, no: '29 Eylül 2026 remaster sürümü. Path tracing en ağır ayar; açarsan ölçekleyiciyi Performans modunda ve oyun içi kare üretimiyle kullan.', noAmd: 'FSR 4, FSR kare üretimi ve Anti-Lag 2 oyunda yerleşik. Adrenalin 26.9.2 bu oyun için optimizasyon içeriyor.', en: { no: 'The 29 September 2026 remaster. Path tracing is the heaviest setting; if you turn it on, use the upscaler in Performance mode with in-game frame generation.', noAmd: 'FSR 4, FSR frame generation and Anti-Lag 2 are built into the game. Adrenalin 26.9.2 contains optimizations for this game.' } },
  { n: 'Gothic 1 Remake', ids: { steam: '1297900' }, t: 'aks', y: 3, ow: 1, f: 'fsr31', fg: 1, rt: 0, dl: 1, dfg: 1, no: 'Unreal Engine 5. Haziran yamasından sonra oyun içi FSR kare üretiminin bozulduğu bildirildi; sorun yaşarsan oyun içi kare üretimini kapat. Shader derleme takılmaları sürücüyle çözülmez.', noAmd: "Oyun AMD'nin FSR 4 yükseltme listesinde; Adrenalin'de AMD FSR Yükseltme'yi etkinleştir. Oyun içi kare üretimini kapatırsan yerine AFMF kullanabilirsin.", en: { no: 'Unreal Engine 5. In-game FSR frame generation was reported broken after the June patch; if you have problems, turn off in-game frame generation. Shader compilation stutter is not fixed by the driver.', noAmd: "The game is on AMD's FSR 4 upgrade list; turn on FSR Upscaling in Adrenalin. If you turn off in-game frame generation, you can use AFMF instead." } },
  { n: 'NBA 2K26', ids: { steam: '3472040' }, t: 'yar', y: 1, f: 'fsr3', ac: 'EAC', rt: 0, dl: 1, no: 'Atış zamanlaması gecikmeye duyarlı. Kare üretimi kullanma, düşük gecikme ayarı açık kalsın.', en: { no: 'Shot timing is sensitive to latency. Do not use frame generation; keep the low latency setting on.' } },
  { n: 'Age of Empires III: Definitive Edition', ids: { steam: '933110' }, t: 'haf', y: 1, f: 'fsr1', rt: 0, no: "Kalabalık savaşlarda işlemci sınırlar. Oyundaki FSR 1'i kapalı tut; kart native çözünürlükte rahat çalışır.", en: { no: 'In crowded battles the processor is the limit. Keep the in-game FSR 1 off; the card runs comfortably at native resolution.' } },
  { n: 'Mount & Blade II: Bannerlord', ids: { steam: '261550' }, t: 'haf', y: 1, f: 'yok', rt: 0, dl: 1, no: 'Darboğaz ekran kartı değil, işlemcinin tek çekirdeği. Büyük savaşlarda FPS düşüyorsa Savaş Boyutu ayarını düşür; grafik ayarları fazla fark yaratmaz. Oyun DirectX 11 kullanır, FSR yok.', en: { no: 'The bottleneck is not the graphics card but a single processor core. If FPS drops in big battles, lower the Battle Size setting; graphics settings make little difference. The game uses DirectX 11 and has no FSR.' } },
  { n: 'Windrose', ids: { steam: '3041230' }, t: 'koop', y: 3, f: 'fsr4', fg: 1, rt: 0, dl: 1, dfg: 1, no: 'Erken erişim, Unreal Engine 5.', noAmd: 'FSR 4 (Redstone) ve kare üretimi oyunda yerleşik.', en: { no: 'Early access, Unreal Engine 5.', noAmd: 'FSR 4 (Redstone) and frame generation are built into the game.' } },
  // Tür ve yük Steam mağazasından (steamstore.js > classify), özellikler AMD ve NVIDIA listelerinden
  { n: 'Call of Duty: Modern Warfare 4', ids: { steam: '4435490' }, t: 'rek', y: 2, f: 'fsr4', fg: 1, al: 1, dl: 1, dfg: 1, rt: 1, ac: 'Ricochet', noAmd: "26.10.1 RX 6000 ve üstündeki takılmaları düzeltti. 26.12.1'de RX 9000 serisinde uzak arazide mor renk bozulması bilinen sorun.", en: { noAmd: '26.10.1 fixed stuttering on the RX 6000 series and newer. In 26.12.1, purple corruption in distant terrain is a known issue on the RX 9000 series.' } },
  { n: 'Path of Exile 2', ids: { steam: '2694490' }, t: 'koop', y: 2, f: 'fsr4', dl: 1, rt: 0 },
  { n: 'Borderlands 4', ids: { steam: '1285190' }, t: 'aks', y: 4, f: 'fsr31', fg: 1, dl: 1, dfg: 1, rt: 0 },
  { n: 'DOOM: The Dark Ages', ids: { steam: '3017860' }, t: 'aks', y: 4, f: 'fsr4', fg: 1, dl: 1, dfg: 1, rr: 1, rt: 'zorunlu', no: 'Işın izleme destekli ekran kartı şart (Steam sistem gereksinimi).', en: { no: 'A ray-tracing capable graphics card is required (Steam system requirements).' } },
  { n: 'Clair Obscur: Expedition 33', ids: { steam: '1903340' }, t: 'aks', y: 4, f: 'fsr4', fg: 1, dl: 1, dfg: 1, rt: 0 },
  { n: 'Phantom Blade Zero', ids: { steam: '4115450' }, t: 'aks', y: 3, f: 'fsr4', fg: 1, dl: 1, dfg: 1, rr: 1, rt: 'pt', noAmd: '26.11.2, RX 9000 serisinde karakter saçlarındaki görüntü bozulmasını düzeltti.', en: { noAmd: '26.11.2 fixed visual corruption on character hair on the RX 9000 series.' } },
  { n: 'Resident Evil Requiem', ids: { steam: '3764200' }, t: 'aks', y: 2, f: 'fsr4', fg: 1, dl: 1, dfg: 1, rr: 1, rt: 'pt', noAmd: "26.11.2, gölgelendirici önbelleği sıfırlandıktan sonraki ilk açılışta görülen çökmeyi düzeltti (RX 7000 ve üstü).", en: { noAmd: '26.11.2 fixed the crash on first launch after resetting the shader cache (RX 7000 series and newer).' } },
  { n: 'Civilization VII', ids: { steam: '1295660' }, aka: ["Sid Meier's Civilization VII"], t: 'haf', y: 2, f: 'fsr31', rt: 0 },
  { n: 'ENDLESS Legend 2', ids: { steam: '3407390' }, t: 'haf', y: 2, f: 'fsr4', rt: 0 },
  { n: 'GTA V Enhanced', ids: { steam: '3240220' }, t: 'aks', y: 2, ow: 1, f: 'fsr31', fg: 1, dl: 1, dfg: 1, ac: 'BattlEye (Online)', rt: 1 },
  { n: 'Starfield', ids: { steam: '1716740' }, t: 'aks', y: 3, ow: 1, f: 'fsr3', fg: 1, dl: 1, dfg: 1, rt: 0, noAmd: "26.9.1 RX 9000'de Starfield çökmelerini düzeltti.", en: { noAmd: '26.9.1 fixed Starfield crashes on the RX 9000 series.' } },
  { n: 'Forza Horizon 5', ids: { steam: '1551360' }, t: 'yar', y: 2, ow: 1, f: 'fsr2', dl: 1, rt: 1, dfg: 1 },
  { n: 'Minecraft (Java)', t: 'haf', y: 1, f: 'yok', rt: 0 },
  { n: 'Civilization VI', ids: { steam: '289070' }, aka: ["Sid Meier's Civilization VI"], t: 'haf', y: 1, f: 'yok', rt: 0 },
  { n: 'Hades II', ids: { steam: '1145350' }, t: 'haf', y: 1, f: 'yok', cpu: 0, rt: 0 },
  // Kullanıcının kütüphanesinden eklenenler (tür ve yük; teknoloji bilgisinin kalanı dosyalardan okunur)
  { n: 'Indiana Jones and the Great Circle', ids: { steam: '2677660' }, t: 'aks', y: 4, rt: 'zorunlu', f: 'fsr3', dl: 1, dfg: 1, rr: 1, no: 'Işın izleme destekli ekran kartı şart; motor her zaman RT aydınlatma kullanır. Doku havuzu boyutunu (Texture Pool Size) VRAM\'e göre seç; fazlası takılma yapar.', en: { no: 'A ray-tracing capable graphics card is required; the engine always uses RT lighting. Choose the Texture Pool Size according to your VRAM; more than that causes stutter.' } },
  { n: 'Age of Empires IV', ids: { steam: '1466860' }, t: 'haf', y: 1, rt: 0, no: 'Strateji oyunu; kalabalık haritalarda işlemci sınırlar.', en: { no: 'Strategy game; on crowded maps the processor is the limit.' } },
  { n: 'Age of Empires II: Definitive Edition', ids: { steam: '813780' }, t: 'haf', y: 1, rt: 0 },
  { n: 'Europa Universalis V', ids: { steam: '3450310' }, t: 'haf', y: 1, rt: 0, dl: 1, no: 'Darboğaz işlemci; oyun ilerledikçe simülasyon yavaşlar. Grafik ayarları hızı pek etkilemez.', en: { no: 'The bottleneck is the processor; the simulation slows down as the game progresses. Graphics settings hardly affect speed.' } },
  { n: 'Old World', ids: { steam: '597180' }, t: 'haf', y: 1, rt: 0 },
  { n: 'Foundation', ids: { steam: '690830' }, t: 'haf', y: 1, rt: 0 },
  { n: 'Knights of Honor II: Sovereign', ids: { steam: '736820' }, t: 'haf', y: 1, rt: 0 },
  { n: "Assassin's Creed Valhalla", ids: { steam: '2208920' }, t: 'aks', y: 2, ow: 1, rt: 0, f: 'fsr1' },
  { n: "Assassin's Creed Odyssey", ids: { steam: '812140' }, t: 'aks', y: 2, ow: 1, rt: 0 },
  { n: "Assassin's Creed IV Black Flag", ids: { steam: '242050' }, t: 'aks', y: 1, rt: 0 },
];

const byNorm = new Map(), byLoose = new Map(), bySteam = new Map();
for (const g of G) {
  for (const name of [g.n, ...(g.aka || [])]) {
    byNorm.set(norm(name), g);
    byLoose.set(normLoose(name), g);
  }
  if (g.ids && g.ids.steam) bySteam.set(g.ids.steam, g);
}

function match(game) {
  if (game.appid && bySteam.has(String(game.appid))) return bySteam.get(String(game.appid));
  if (!game.name) return null;
  return byNorm.get(norm(game.name)) || byLoose.get(normLoose(game.name)) || null;
}

module.exports = { G, match };
