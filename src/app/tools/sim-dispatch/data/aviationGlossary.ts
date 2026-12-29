import type { Locale } from '@/lib/i18n';

export interface GlossaryEntry {
  title: string;
  what: string;
  howToSet: string;
}

const TR_GLOSSARY: Record<string, GlossaryEntry> = {
  depArr: {
    title: 'Kalkış & Varış (DEP / ARR — ICAO)',
    what: 'Her havalimanını dünyada tekil olarak tanımlayan 4 harfli ICAO kodudur (ör. LTFM = İstanbul, EDDF = Frankfurt).',
    howToSet: 'Katalogdan arayarak seçebilir veya listede olmayan herhangi bir meydanın 4 harfli ICAO kodunu doğrudan yazabilirsiniz.',
  },
  alternate: {
    title: 'Yedek Meydan (Alternate — ALTN)',
    what: 'Varış meydanında hava durumu, pist kapanması veya acil durum nedeniyle iniş yapılamazsa yönelinecek alternatif havalimanıdır.',
    howToSet: 'Kalkış ve varış seçtiğinizde sistem en uygun yakın meydanları otomatik önerir; hava durumu VFR/iyi olan ve uçağınızın pist uzunluğu ihtiyacını karşılayan bir meydan tercih edilir.',
  },
  airline: {
    title: 'Havayolu & Radyo Çağrı Adı',
    what: 'Seçilen havayolu, uçuş numarası (IATA, ör. TK1587) ve ATC frekanslarında kullanılan ICAO çağrı kodunu (ör. THY1587 / "TURKISH") otomatik belirler.',
    howToSet: 'Listeden havayolu seçebilir veya "Özel / Serbest Giriş" ile kendi sanal havayolu çağrı kodunuzu yazabilirsiniz.',
  },
  callsign: {
    title: 'Çağrı Kodu (Callsign)',
    what: 'ATC telsiz konuşmalarında ve uçuş planında kullanılan 3 harfli havayolu ICAO kodu + rakam ve harflerden oluşan çağrı kodudur (ör. THY4KA, PGT72A, DLH6EN). Frekans karışıklığını önlemek için ticari uçuş numarasından (ör. TK1587) bağımsız olabilir.',
    howToSet: 'Havayolu seçildiğinde veya zar ikonuna basıldığında otomatik üretilir; dilerseniz her zaman elle düzenleyebilirsiniz.',
  },
  flightNumber: {
    title: 'Uçuş Numarası (Flight Number)',
    what: 'Ticari tarifede görünen 2 karakterli IATA kodu + sayısal uçuş numarasıdır (ör. PC2044, TK1587).',
    howToSet: 'Bilet/OFP başlığında görünür; havayoluna göre otomatik oluşur ve istenildiği zaman düzenlenebilir.',
  },
  aircraft: {
    title: 'Uçak Profili',
    what: 'Seçilen uçağın boş ağırlığı (OEW), maksimum ağırlık limitleri (MZFW/MTOW/MLW), yolcu kapasitesi, seyir hızı ve saatlik yakıt tüketim değerlerini belirler.',
    howToSet: 'Uçuş simülatörünüzde uçurduğunuz modele birebir uygun profili seçin; tüm yakıt ve denge hesabı buna göre yapılır.',
  },
  pax: {
    title: 'Yolcu Sayısı (PAX)',
    what: 'Uçaktaki toplam yolcu sayısıdır. Her yolcu ortalama bagajıyla birlikte 82–100 kg (uçağa göre) olarak ağırlık hesabına eklenir.',
    howToSet: 'Gerçekçi bir doluluk için kapasitenin %70–90’ı arasında değer seçebilir, kısa pist veya yüksek sıcaklıkta azaltabilirsiniz.',
  },
  cargo: {
    title: 'Kargo Ağırlığı (Cargo)',
    what: 'Yolcu bagajları haricinde ambara yüklenen ekstra ticari kargo ağırlığıdır.',
    howToSet: 'Kargo ekledikçe ZFW ve yakıt tüketimi artar. MZFW limitini aşmamaya dikkat edin.',
  },
  costIndex: {
    title: 'Cost Index (CI)',
    what: 'Yakıt maliyeti ile uçuş süresi (zaman) maliyeti arasındaki denge katsayısıdır. Düşük CI daha ekonomik ve biraz daha yavaş seyir, yüksek CI daha hızlı ve daha çok yakıt yakan seyir anlamına gelir.',
    howToSet: 'B737-800 için genelde 15–40 (ekonomik ~15–25), A320 için 10–35, geniş gövde B777/B787 için 40–70 aralığı kullanılır. Gecikme varsa artırılır.',
  },
  contingency: {
    title: 'Contingency Yakıtı (%)',
    what: 'Beklenmedik baş rüzgârı, rota uzaması veya trafik kaynaklı gecikmeleri karşılamak için Trip Fuel üzerine eklenen emniyet rezerv yüzdesidir.',
    howToSet: 'Standart Avrupa/Türkiye IFR uçuşlarında %5 kullanılır. İyi hava ve kısa rotalarda %3, kötü hava/yoğun trafikte %10–15 tercih edilir.',
  },
  stdUtc: {
    title: 'Kalkış Saati (STD — UTC / Zulu)',
    what: 'Dünya genelinde saat dilimi karışıklığını önlemek için havacılıkta tüm uçuş planları ve METAR/TAF raporları UTC (Zulu, "Z") saatine göre düzenlenir.',
    howToSet: 'Planladığınız kalkış saatini UTC olarak girin; örneğin Türkiye saati (TSİ) = UTC + 3 saattir.',
  },
  airac: {
    title: 'AIRAC Döngüsü (Navigasyon Veritabanı)',
    what: 'AIRAC (Aeronautical Information Regulation And Control), dünya genelindeki airway, waypoint, SID/STAR ve pist verilerinin her 28 günde bir güncellenen sürüm kodudur (YYCC, ör. 1802 veya 2613).',
    howToSet: 'Simülatörünüzdeki FMC/MCDU veritabanı sürümünü seçin (ör. X-Plane 11 varsayılanı için 1802, güncel Navigraph için 2613) veya özel 4 haneli döngü girin.',
  },
  routeDist: {
    title: 'Rota Mesafesi & Büyük Çember (GC)',
    what: 'Büyük çember (Great Circle) iki nokta arasındaki en kısa mesafedir; gerçek uçuş rotası ise airway ve SID/STAR kıvrımları nedeniyle genellikle %4–12 daha uzundur.',
    howToSet: 'OFP’deki yakıt ve süre hesabı doğrudan rota mesafesini baz alır.',
  },
  eet: {
    title: 'Tahmini Uçuş Süresi (EET)',
    what: 'Estimated Enroute Time — kalkıştan inişe havada geçen tahmini süredir. Taksi süreleri dahil toplam süre "Blok Süre" olarak geçer.',
    howToSet: 'Seyir rüzgârı (karşı/arka rüzgâr) ve Cost Index değerinden doğrudan etkilenir.',
  },
  flightLevel: {
    title: 'Seyir İrtifası (FL — RVSM Kuralı)',
    what: 'Flight Level, standart basınç (1013 hPa) esas alınarak 100 ft’in katlarıyla ifade edilen seyir irtifasıdır (ör. FL360 = 36.000 ft).',
    howToSet: 'RVSM yarım daire kuralına göre: Doğuya (000°–179°) giden uçuşlar TEK seviyeler (FL310, FL330, FL350, FL370); Batıya (180°–359°) gidenler ÇİFT seviyeler (FL300, FL320, FL340, FL360) kullanır.',
  },
  sidStar: {
    title: 'SID / STAR / Yaklaşma',
    what: 'SID (Standard Instrument Departure) kalkıştan airway’e bağlayan standart tırmanış rotası; STAR (Standard Terminal Arrival Route) airway’den yaklaşmaya indiren standart varış rotasıdır.',
    howToSet: 'Aktif pist rüzgârına göre belirlenir. Simülatörde FMC/MCDU’nun DEP/ARR sayfasından seçilir.',
  },
  stepClimb: {
    title: 'Step Climb (Kademeli Tırmanış)',
    what: 'Uçak yakıt yakıp hafifledikçe daha verimli ve daha yüksek bir seyir seviyesine (ör. FL340 → FL360) çıkma planıdır.',
    howToSet: 'Kısa ve orta mesafeli uçuşlarda genelde gerekmez; uzun menzilde yakıt tasarrufu için uygulanır.',
  },
  taxiFuel: {
    title: 'Taxi Fuel',
    what: 'Kapıdan (gate) kalkış pistine kadar APU ve yerdeki motor çalışması sırasında harcanan yakıttır.',
    howToSet: 'Büyük yoğun meydanlarda 15–25 dk, küçük meydanlarda 8–12 dk taksi süresine göre otomatik hesaplanır.',
  },
  tripFuel: {
    title: 'Trip Fuel',
    what: 'Kalkış koşusundan varış meydanına teker koyana kadar tırmanış, seyir ve alçalma için gereken ana yakıttır.',
    howToSet: 'Rota mesafesi, rüzgâr, uçak ağırlığı ve Cost Index üzerinden otomatik hesaplanır.',
  },
  alternateFuel: {
    title: 'Alternate Fuel',
    what: 'Varış meydanından pas geçip (go-around) seçilen yedek meydana (ALTN) uçup inmek için gereken yakıttır.',
    howToSet: 'Yedek meydanın varış meydanına uzaklığına göre hesaplanır.',
  },
  finalReserve: {
    title: 'Final Reserve Fuel',
    what: 'Yedek meydan üzerinde acil durum beklemesi (holding) için her koşulda depoda kalması gereken yasal son rezervdir.',
    howToSet: 'Jet uçaklar için 30 dakika, genel havacılık (GA) için 45 dakika bekleme esas alınır.',
  },
  extraFuel: {
    title: 'Extra / Tankering Fuel',
    what: 'Kaptanın hava durumu, yoğun trafik veya iniş meydanındaki yüksek yakıt fiyatı nedeniyle kendi takdiriyle eklediği ilave yakıttır.',
    howToSet: 'İhtiyaç yoksa 0 bırakın; fırtına/bekleme ihtimali varsa 15–30 dk uçuşa eşdeğer ekleyin.',
  },
  blockFuel: {
    title: 'Block Fuel (Toplam Yakıt)',
    what: 'Motor çalıştırmadan önce uçağın tanklarında bulunması gereken TOPLAM yakıt miktarıdır (Taxi + Trip + Contingency + Alternate + Final Reserve + Extra).',
    howToSet: 'Simülatörünüzün Weight & Balance veya EFB yakıt yükleme ekranına bu değeri girin.',
  },
  efob: {
    title: 'EFOB (Tahmini İniş Yakıtı)',
    what: 'Estimated Fuel On Board — varış meydanına indiğinizde depoda kalması beklenen yakıttır.',
    howToSet: 'Final Reserve + Alternate (+ kalan Extra/Contingency) toplamından düşük olmamalıdır.',
  },
  oew: {
    title: 'OEW (Operating Empty Weight)',
    what: 'Uçağın mürettebat, ikram ve operasyon donanımı dahil ancak yolcu, kargo ve yakıt HARİÇ boş ağırlığıdır.',
    howToSet: 'Uçak modeline göre sabittir; otomatik alınır.',
  },
  payload: {
    title: 'Payload (Ticari Yük)',
    what: 'Yolcu (bagaj dahil) ve kargo ağırlıklarının toplamıdır.',
    howToSet: 'ZFW = OEW + Payload olarak hesaplanır.',
  },
  zfw: {
    title: 'ZFW / MZFW (Sıfır Yakıt Ağırlığı)',
    what: 'Yakıt hariç uçağın toplam ağırlığıdır (OEW + Payload). MZFW bu ağırlığın yapısal üst sınırıdır.',
    howToSet: 'FMC/MCDU INIT B veya PERF INIT sayfasına girilen en kritik değerlerden biridir. MZFW aşılmamalıdır.',
  },
  tow: {
    title: 'TOW / MTOW (Kalkış Ağırlığı)',
    what: 'Taksi yakıtı harcandıktan sonra pist başında kalkış anındaki toplam ağırlıktır (ZFW + Takeoff Fuel). MTOW maksimum kalkış limitidir.',
    howToSet: 'V1/VR/V2 hızlarını ve gereken pist uzunluğunu doğrudan etkiler. Limit aşılırsa yük veya ekstra yakıtı azaltın.',
  },
  ldw: {
    title: 'LDW / MLW (İniş Ağırlığı)',
    what: 'Varış meydanına iniş anındaki tahmini ağırlıktır (TOW − Trip Fuel). MLW iniş takımı yapısal limitidir.',
    howToSet: 'MLW aşılırsa inişte aşırı ağırlık riski oluşur; fazla ekstra yakıtı azaltın veya daha kısa kalkış ağırlığı planlayın.',
  },
  metarTaf: {
    title: 'METAR, TAF & Uçuş Kategorisi',
    what: 'METAR anlık havalimanı gözlem raporu, TAF ise gelecek 24–30 saatlik tahmin raporudur. Kategoriler: VFR (açık/iyi), MVFR (sınırda), IFR (düşük görüş/tavan, aletli uçuş), LIFR (çok düşük görüş/sis).',
    howToSet: 'QNH değerini altimetreye girin; rüzgâr yönü kalkış/iniş pistini ve yan rüzgârı belirler.',
  },
  qnh: {
    title: 'QNH (Altimetre Basıncı)',
    what: 'Deniz seviyesine indirgenmiş yerel atmosfer basıncıdır (hPa veya inHg). Geçiş irtifasının (Transition Altitude) altında altimetreye bu değer girilir.',
    howToSet: 'Örn: QNH 1018 hPa (yaklaşık 30.06 inHg). Geçiş irtifası üzerinde STD (1013 hPa / 29.92 inHg) kullanılır.',
  },
  notam: {
    title: 'NOTAM Özeti',
    what: 'Notice to Air Missions — pist/taksiyolu çalışması, arızalı radyo seyrüsefer yardımcıları (ILS/VOR) veya hava sahası kısıtlamalarını bildiren operasyon duyurularıdır.',
    howToSet: 'Buradaki özet simülatör eğitimi amaçlıdır; kalkış öncesi yaklaşma ve pist uyumluluğunu kontrol edin.',
  },
  navLog: {
    title: 'Nav Log (TOC / TOD / ETE)',
    what: 'Rota üzerindeki her noktanın (waypoint) başlığı, bacak mesafesi, beklenen irtifa ve toplam geçiş süresini (ETE) gösterir. TOC tırmanış sonu, TOD alçalma başlangıcıdır.',
    howToSet: 'Seyir sırasında uçuş süresi ve kalan yakıtı takip etmek için kullanın.',
  },
};

const EN_GLOSSARY: Record<string, GlossaryEntry> = {
  depArr: {
    title: 'Departure & Arrival (DEP / ARR — ICAO)',
    what: 'The unique 4-letter ICAO identifier assigned to every airport worldwide (e.g. LTFM = Istanbul, EDDF = Frankfurt).',
    howToSet: 'Search and pick from the catalog, or type any 4-letter ICAO code directly for live lookup.',
  },
  alternate: {
    title: 'Alternate Airport (ALTN)',
    what: 'A backup airport to divert to if weather, runway closure, or an emergency prevents landing at your destination.',
    howToSet: 'Nearby alternates are suggested automatically once ARR is set. Prefer an airport with good weather and adequate runway length.',
  },
  airline: {
    title: 'Airline & Radio Callsign',
    what: 'Sets the airline’s commercial flight number prefix (IATA, e.g. TK1587) and ATC radio callsign (e.g. THY4KA / "TURKISH").',
    howToSet: 'Select an operator from the list or choose "Custom / Free Entry" to enter your own virtual airline identifiers.',
  },
  callsign: {
    title: 'ATC Callsign',
    what: 'The 3-letter ICAO operator code plus alphanumeric characters used on ATC radio and flight plans (e.g. THY4KA, DLH6EN). Often differs from the commercial flight number to prevent callsign confusion.',
    howToSet: 'Generated automatically when selecting an airline or clicking the dice icon; editable anytime.',
  },
  flightNumber: {
    title: 'Flight Number',
    what: 'The commercial schedule identifier combining the 2-character IATA airline code and digits (e.g. TK1587, LH1304).',
    howToSet: 'Displayed on the OFP header; auto-generated per airline and freely editable.',
  },
  aircraft: {
    title: 'Aircraft Profile',
    what: 'Defines empty weight (OEW), structural limits (MZFW/MTOW/MLW), passenger capacity, cruise speed, and fuel burn rates.',
    howToSet: 'Pick the profile matching your simulator aircraft so all fuel and weight calculations align accurately.',
  },
  pax: {
    title: 'Passengers (PAX)',
    what: 'Total number of passengers on board. Each passenger (with baggage) adds roughly 82–100 kg depending on aircraft type.',
    howToSet: 'Use 70–90% of capacity for realistic load factors, or reduce on short runways and hot/high airports.',
  },
  cargo: {
    title: 'Cargo Weight',
    what: 'Extra commercial belly freight loaded in addition to passenger baggage.',
    howToSet: 'Higher cargo increases ZFW and trip fuel burn. Stay within the aircraft’s MZFW limit.',
  },
  costIndex: {
    title: 'Cost Index (CI)',
    what: 'Ratio of time-related cost to fuel cost. Lower CI flies more economically and slightly slower; higher CI flies faster while burning more fuel.',
    howToSet: 'Typical ranges: 15–40 for B737-800, 10–35 for A320, and 40–70 for widebodies (B777/B787). Increase when making up delays.',
  },
  contingency: {
    title: 'Contingency Fuel (%)',
    what: 'Safety percentage added on top of Trip Fuel to cover unexpected headwinds, reroutes, or ATC delays.',
    howToSet: '5% is standard for IFR flights. Use 3% on short routes in clear weather, or 10–15% for poor weather and heavy congestion.',
  },
  stdUtc: {
    title: 'Departure Time (STD — UTC / Zulu)',
    what: 'All aviation flight plans and METAR/TAF weather reports use Coordinated Universal Time (UTC / "Z") to eliminate time-zone ambiguity.',
    howToSet: 'Enter your scheduled off-block departure time in UTC.',
  },
  airac: {
    title: 'AIRAC Cycle (NavData Version)',
    what: 'AIRAC (Aeronautical Information Regulation And Control) is the 28-day navigation database cycle code (YYCC, e.g. 1802 or 2613) governing airways, waypoints, and SID/STAR revisions.',
    howToSet: 'Match the NavData cycle installed in your simulator FMC/MCDU (e.g. 1802 for default X-Plane 11, 2613 for current Navigraph), or enter any custom 4-digit cycle.',
  },
  routeDist: {
    title: 'Route Distance & Great Circle (GC)',
    what: 'Great Circle is the shortest spherical distance between two airports; actual airway and SID/STAR routing is typically 4–12% longer.',
    howToSet: 'Fuel burn and flight time in the OFP are calculated from the full routed distance.',
  },
  eet: {
    title: 'Estimated Enroute Time (EET)',
    what: 'Estimated airborne duration from takeoff to touchdown. Total time including taxi is called Block Time.',
    howToSet: 'Directly affected by cruise winds (headwind/tailwind) and your selected Cost Index.',
  },
  flightLevel: {
    title: 'Cruise Flight Level (FL — RVSM)',
    what: 'Altitude expressed in hundreds of feet above standard pressure (1013 hPa), e.g. FL360 = 36,000 ft.',
    howToSet: 'Under the RVSM semicircular rule: Eastbound tracks (000°–179°) fly ODD levels (FL310, FL330, FL350); Westbound (180°–359°) fly EVEN levels (FL300, FL320, FL340).',
  },
  sidStar: {
    title: 'SID / STAR / Approach',
    what: 'SID (Standard Instrument Departure) links the runway to the airway network; STAR (Standard Terminal Arrival Route) transitions from enroute to the approach.',
    howToSet: 'Selected based on active runway wind direction and entered on the FMC/MCDU DEP/ARR page.',
  },
  stepClimb: {
    title: 'Step Climb',
    what: 'Planned climbs to higher, more fuel-efficient cruise levels (e.g. FL340 → FL360) as the aircraft burns fuel and gets lighter.',
    howToSet: 'Rarely needed on short/medium hops; used on long-haul flights to improve fuel efficiency.',
  },
  taxiFuel: {
    title: 'Taxi Fuel',
    what: 'Fuel burned by the APU and engines on the ground while taxiing from the gate to the departure runway.',
    howToSet: 'Estimated automatically from taxi duration (typically 15–25 min at major hubs, 8–12 min at smaller fields).',
  },
  tripFuel: {
    title: 'Trip Fuel',
    what: 'Primary fuel required for climb, cruise, and descent from takeoff roll to touchdown at the destination.',
    howToSet: 'Computed automatically from route distance, winds aloft, aircraft weight, and Cost Index.',
  },
  alternateFuel: {
    title: 'Alternate Fuel',
    what: 'Fuel needed to execute a missed approach at the destination, fly to the alternate airport (ALTN), and land.',
    howToSet: 'Calculated from the distance between the destination and the selected alternate.',
  },
  finalReserve: {
    title: 'Final Reserve Fuel',
    what: 'Mandatory legal reserve kept in the tanks for emergency holding over the alternate airport.',
    howToSet: 'Based on 30 minutes of holding for jet aircraft and 45 minutes for general aviation (GA).',
  },
  extraFuel: {
    title: 'Extra / Tankering Fuel',
    what: 'Discretionary fuel added by the captain for holding, weather deviations, or fuel tankering.',
    howToSet: 'Leave at 0 for normal operations, or add 15–30 minutes equivalent if thunderstorms or delays are expected.',
  },
  blockFuel: {
    title: 'Block Fuel (Total Fuel)',
    what: 'Total fuel loaded in the tanks prior to engine start (Taxi + Trip + Contingency + Alternate + Final Reserve + Extra).',
    howToSet: 'Enter this figure into your simulator’s Weight & Balance menu or EFB fuel loader.',
  },
  efob: {
    title: 'EFOB (Estimated Fuel On Board)',
    what: 'Remaining fuel expected in the tanks upon landing at the destination airport.',
    howToSet: 'Should never fall below Final Reserve + Alternate fuel.',
  },
  oew: {
    title: 'OEW (Operating Empty Weight)',
    what: 'Base weight of the aircraft including crew, catering, and standard equipment, excluding passengers, cargo, and fuel.',
    howToSet: 'Fixed per aircraft model and populated automatically.',
  },
  payload: {
    title: 'Payload',
    what: 'Combined weight of passengers (including baggage) and commercial cargo.',
    howToSet: 'Used directly in ZFW = OEW + Payload.',
  },
  zfw: {
    title: 'ZFW / MZFW (Zero Fuel Weight)',
    what: 'Total weight of the aircraft without fuel (OEW + Payload). MZFW is the structural maximum limit.',
    howToSet: 'One of the key figures entered into FMC/MCDU INIT B or PERF INIT. Never exceed MZFW.',
  },
  tow: {
    title: 'TOW / MTOW (Takeoff Weight)',
    what: 'Total aircraft weight at brake release after taxi fuel is burned (ZFW + Takeoff Fuel). MTOW is the maximum structural takeoff limit.',
    howToSet: 'Directly governs V1/VR/V2 speeds and required runway length. Reduce payload or extra fuel if exceeded.',
  },
  ldw: {
    title: 'LDW / MLW (Landing Weight)',
    what: 'Estimated aircraft weight upon touchdown at the destination (TOW − Trip Fuel). MLW is the structural landing gear limit.',
    howToSet: 'Exceeding MLW risks an overweight landing; trim extra fuel or payload when needed.',
  },
  metarTaf: {
    title: 'METAR, TAF & Flight Category',
    what: 'METAR is the current airport weather observation; TAF forecasts the next 24–30 hours. Categories: VFR (clear), MVFR (marginal), IFR (low ceiling/visibility), LIFR (very low visibility/fog).',
    howToSet: 'Set QNH on your altimeter and check wind direction to verify active runways and crosswinds.',
  },
  qnh: {
    title: 'QNH (Altimeter Setting)',
    what: 'Local atmospheric pressure reduced to sea level (hPa or inHg), dialed into the altimeter below Transition Altitude.',
    howToSet: 'Example: QNH 1018 hPa (~30.06 inHg). Switch to STD (1013 hPa / 29.92 inHg) above Transition Altitude.',
  },
  notam: {
    title: 'NOTAM Summary',
    what: 'Notice to Air Missions — operational advisories covering runway/taxiway closures, navaid outages (ILS/VOR), or airspace restrictions.',
    howToSet: 'Provided here for simulator training; review runway and approach availability before departure.',
  },
  navLog: {
    title: 'Nav Log (TOC / TOD / ETE)',
    what: 'Lists each route waypoint with heading, leg distance, planned altitude, and cumulative elapsed time (ETE). TOC = Top of Climb, TOD = Top of Descent.',
    howToSet: 'Use during cruise to monitor flight progress and remaining fuel against plan.',
  },
};

const DE_GLOSSARY: Record<string, GlossaryEntry> = {
  depArr: {
    title: 'Abflug & Ziel (DEP / ARR — ICAO)',
    what: 'Der weltweit eindeutige 4-stellige ICAO-Code jedes Flughafens (z. B. LTFM = Istanbul, EDDF = Frankfurt).',
    howToSet: 'Wähle aus dem Katalog oder gib einen beliebigen 4-stelligen ICAO-Code direkt für die Live-Abfrage ein.',
  },
  alternate: {
    title: 'Ausweichflughafen (Alternate — ALTN)',
    what: 'Ein Ersatzflughafen, falls Wetter, Bahn-Sperrung oder ein Notfall die Landung am Zielflughafen verhindern.',
    howToSet: 'Nach Eingabe des Ziels werden nahegelegene Ausweichflughäfen automatisch vorgeschlagen. Bevorzuge gutes Wetter und ausreichende Bahnlänge.',
  },
  airline: {
    title: 'Fluggesellschaft & Funkrufzeichen',
    what: 'Legt das IATA-Präfix der Flugnummer (z. B. LH1304) sowie das ICAO-Rufzeichen im Sprechfunk fest (z. B. DLH6EN / „LUFTHANSA“).',
    howToSet: 'Wähle eine Airline aus der Liste oder „Benutzerdefiniert / Freie Eingabe“ für eigene virtuelle Fluggesellschaften.',
  },
  callsign: {
    title: 'Rufzeichen (Callsign)',
    what: '3-stelliger ICAO-Airline-Code plus alphanumerische Kennung für ATC-Funk und Flugplan (z. B. DLH6EN, THY4KA). Weicht oft von der kommerziellen Flugnummer ab, um Verwechslungen zu vermeiden.',
    howToSet: 'Wird bei Airline-Auswahl oder per Würfel-Symbol automatisch erzeugt und kann jederzeit bearbeitet werden.',
  },
  flightNumber: {
    title: 'Flugnummer (Flight Number)',
    what: 'Die kommerzielle Flugkennung aus 2-stelligem IATA-Code und Ziffern (z. B. LH1304, TK1587).',
    howToSet: 'Erscheint im OFP-Kopf; wird automatisch generiert und lässt sich frei anpassen.',
  },
  aircraft: {
    title: 'Flugzeugprofil',
    what: 'Bestimmt Leergewicht (OEW), Gewichtslimits (MZFW/MTOW/MLW), Sitzplatzkapazität, Reisegeschwindigkeit und Treibstoffverbrauch.',
    howToSet: 'Wähle exakt das Profil deines Simulator-Flugzeugs für realistische Fuel- und Gewichtsdaten.',
  },
  pax: {
    title: 'Passagiere (PAX)',
    what: 'Gesamtzahl der Passagiere an Bord. Pro Person werden inkl. Gepäck je nach Typ ca. 82–100 kg berechnet.',
    howToSet: 'Für realistische Auslastung 70–90 % der Kapazität wählen; bei kurzen Bahnen oder Hitze reduzieren.',
  },
  cargo: {
    title: 'Frachtgewicht (Cargo)',
    what: 'Zusätzliche kommerzielle Fracht im Frachtraum neben dem Passagiergepäck.',
    howToSet: 'Mehr Fracht erhöht ZFW und Treibstoffverbrauch. Achte darauf, das MZFW-Limit nicht zu überschreiten.',
  },
  costIndex: {
    title: 'Cost Index (CI)',
    what: 'Verhältnis zwischen zeitabhängigen Kosten und Treibstoffkosten. Niedriger CI bedeutet sparsameren, etwas langsameren Reiseflug; hoher CI fliegt schneller bei höherem Verbrauch.',
    howToSet: 'Typische Werte: 15–40 für B737-800, 10–35 für A320 und 40–70 für Langstreckenjets (B777/B787). Bei Verspätung erhöhen.',
  },
  contingency: {
    title: 'Contingency Fuel (%)',
    what: 'Sicherheitszuschlag auf das Trip Fuel für unerwarteten Gegenwind, Umwege oder ATC-Verzögerungen.',
    howToSet: 'Für reguläre IFR-Flüge sind 5 % Standard. Bei kurzen Schönwetterflügen 3 %, bei schlechtem Wetter oder hohem Verkehr 10–15 %.',
  },
  stdUtc: {
    title: 'Abflugzeit (STD — UTC / Zulu)',
    what: 'In der Luftfahrt werden alle Flugpläne sowie METAR-/TAF-Berichte in UTC (Zulu, „Z“) angegeben, um Zeitzonenfehler zu vermeiden.',
    howToSet: 'Gib die geplante Off-Block-Abflugzeit in UTC ein (MEZ = UTC+1, MESZ = UTC+2).',
  },
  airac: {
    title: 'AIRAC-Zyklus (Navigationsdatenbank)',
    what: 'AIRAC (Aeronautical Information Regulation And Control) ist der 28-tägige Versionscode (YYCC, z. B. 1802 oder 2613) für Luftstraßen, Wegpunkte und SID/STAR-Verfahren.',
    howToSet: 'Wähle den im Simulator-FMC/MCDU installierten Zyklus (z. B. 1802 für X-Plane 11 Standard, 2613 für aktuelles Navigraph) oder gib einen eigenen 4-stelligen Code ein.',
  },
  routeDist: {
    title: 'Routendistanz & Großkreis (GC)',
    what: 'Der Großkreis ist die kürzeste Verbindung zwischen zwei Flughäfen; reale Luftstraßen und SID/STAR sind meist 4–12 % länger.',
    howToSet: 'Treibstoff- und Zeitberechnung im OFP basieren direkt auf der tatsächlichen Routendistanz.',
  },
  eet: {
    title: 'Geschätzte Flugzeit (EET)',
    what: 'Estimated Enroute Time — reine Flugzeit vom Start bis zur Landung. Inklusive Rollzeiten spricht man von der Blockzeit.',
    howToSet: 'Hängt unmittelbar von Höhenwind (Gegen-/Rückenwind) und dem gewählten Cost Index ab.',
  },
  flightLevel: {
    title: 'Reiseflughöhe (FL — RVSM-Regel)',
    what: 'Flight Level in Hunderten Fuß über Standarddruck (1013 hPa), z. B. FL360 = 36.000 ft.',
    howToSet: 'RVSM-Halbkreisregel: Ostkurse (000°–179°) nutzen UNGERADE Flächen (FL310, FL330, FL350); Westkurse (180°–359°) GERADE (FL300, FL320, FL340).',
  },
  sidStar: {
    title: 'SID / STAR / Anflug',
    what: 'SID (Standard Instrument Departure) führt von der Startbahn ins Streckennetz; STAR (Standard Terminal Arrival Route) führt von der Luftstraße in den Anflug.',
    howToSet: 'Richtet sich nach der aktiven Pisten-Windrichtung und wird im FMC/MCDU auf der DEP/ARR-Seite gewählt.',
  },
  stepClimb: {
    title: 'Step Climb (Stufensteigflug)',
    what: 'Geplantes Steigen auf effizientere Flughöhen (z. B. FL340 → FL360), sobald das Flugzeug durch Treibstoffverbrauch leichter wird.',
    howToSet: 'Auf Kurz- und Mittelstrecken meist nicht nötig; auf Langstrecken zur Kraftstoffersparnis genutzt.',
  },
  taxiFuel: {
    title: 'Taxi Fuel (Rolltreibstoff)',
    what: 'Kraftstoff für APU und Triebwerke während des Rollens vom Gate bis zur Startbahn.',
    howToSet: 'Wird anhand typischer Rollzeiten automatisch geschätzt (15–25 Min. an Großflughäfen, 8–12 Min. an kleineren Plätzen).',
  },
  tripFuel: {
    title: 'Trip Fuel',
    what: 'Haupttreibstoff für Steig-, Reise- und Sinkflug vom Startlauf bis zum Aufsetzen am Zielflughafen.',
    howToSet: 'Wird automatisch aus Distanz, Höhenwind, Flugzeuggewicht und Cost Index berechnet.',
  },
  alternateFuel: {
    title: 'Alternate Fuel',
    what: 'Kraftstoff für ein Durchstarten (Go-Around) am Ziel, den Flug zum Ausweichflughafen (ALTN) und die dortige Landung.',
    howToSet: 'Ergibt sich aus der Entfernung zwischen Zielflughafen und gewähltem Ausweichflughafen.',
  },
  finalReserve: {
    title: 'Final Reserve Fuel',
    what: 'Gesetzlich vorgeschriebene Endreserve für Warteschleifen (Holding) am Ausweichflughafen.',
    howToSet: '30 Minuten Holding für Jets, 45 Minuten für die Allgemeine Luftfahrt (GA).',
  },
  extraFuel: {
    title: 'Extra / Tankering Fuel',
    what: 'Freiwillige Zusatzmenge des Kapitäns für Wetterumfliegungen, Warteschleifen oder Tankering.',
    howToSet: 'Im Normalbetrieb auf 0 belassen; bei Gewitter- oder Staugefahr 15–30 Min. Flugzeit ergänzen.',
  },
  blockFuel: {
    title: 'Block Fuel (Gesamttreibstoff)',
    what: 'Gesamte Kraftstoffmenge vor dem Anlassen (Taxi + Trip + Contingency + Alternate + Final Reserve + Extra).',
    howToSet: 'Trage diesen Wert im Weight-&-Balance-Menü oder EFB deines Simulators ein.',
  },
  efob: {
    title: 'EFOB (Geschätzter Restkraftstoff)',
    what: 'Estimated Fuel On Board — voraussichtlicher Treibstoffrest bei der Landung am Ziel.',
    howToSet: 'Darf die Summe aus Final Reserve und Alternate Fuel nicht unterschreiten.',
  },
  oew: {
    title: 'OEW (Betriebsleergewicht)',
    what: 'Operating Empty Weight — Flugzeuggewicht inkl. Besatzung, Catering und Ausrüstung, jedoch OHNE Passagiere, Fracht und Treibstoff.',
    howToSet: 'Modellspezifisch vorgegeben und automatisch übernommen.',
  },
  payload: {
    title: 'Payload (Nutzlast)',
    what: 'Gesamtgewicht aus Passagieren (inkl. Gepäck) und kommerzieller Fracht.',
    howToSet: 'Fließt direkt in ZFW = OEW + Payload ein.',
  },
  zfw: {
    title: 'ZFW / MZFW (Leertankgewicht)',
    what: 'Gesamtgewicht ohne Treibstoff (OEW + Payload). MZFW bezeichnet die strukturelle Obergrenze.',
    howToSet: 'Zentraler Eingabewert für FMC/MCDU INIT B bzw. PERF INIT. MZFW niemals überschreiten.',
  },
  tow: {
    title: 'TOW / MTOW (Startgewicht)',
    what: 'Gesamtgewicht am Pistenanfang nach Verbrauch des Rolltreibstoffs (ZFW + Takeoff Fuel). MTOW ist das maximale Startgewicht.',
    howToSet: 'Bestimmt V1/VR/V2-Geschwindigkeiten und benötigte Startbahnlänge. Bei Überschreitung Nutzlast oder Extra Fuel reduzieren.',
  },
  ldw: {
    title: 'LDW / MLW (Landegewicht)',
    what: 'Voraussichtliches Gewicht bei der Landung am Ziel (TOW − Trip Fuel). MLW ist das strukturelle Fahrwerkslimit.',
    howToSet: 'Bei Überschreitung droht eine Übergewichtslandung; Extra Fuel oder Nutzlast reduzieren.',
  },
  metarTaf: {
    title: 'METAR, TAF & Flugkategorie',
    what: 'METAR ist die aktuelle Wettermeldung am Flughafen, TAF die 24–30h-Vorhersage. Kategorien: VFR (gut), MVFR (grenzwertig), IFR (niedrige Sicht/Wolken), LIFR (sehr geringe Sicht/Nebel).',
    howToSet: 'QNH am Höhenmesser einstellen und Windrichtung für aktive Pisten sowie Seitenwind prüfen.',
  },
  qnh: {
    title: 'QNH (Luftdruck-Einstellung)',
    what: 'Auf Meereshöhe reduzierter lokaler Luftdruck (hPa oder inHg) für den Höhenmesser unterhalb der Übergangshöhe.',
    howToSet: 'Beispiel: QNH 1018 hPa (~30,06 inHg). Oberhalb der Transition Altitude auf STD (1013 hPa / 29,92 inHg) stellen.',
  },
  notam: {
    title: 'NOTAM-Übersicht',
    what: 'Notice to Air Missions — betriebliche Hinweise zu Bahn-/Rollwegsperrungen, ausgefallenen Funkfeuern (ILS/VOR) oder Luftraumbeschränkungen.',
    howToSet: 'Dient hier dem Simulator-Training; vor dem Abflug Pisten- und Anflugverfügbarkeit prüfen.',
  },
  navLog: {
    title: 'Nav Log (TOC / TOD / ETE)',
    what: 'Zeigt jeden Wegpunkt mit Kurs, Abschnittsdistanz, geplanter Höhe und kumulierter Flugzeit (ETE). TOC = Top of Climb, TOD = Top of Descent.',
    howToSet: 'Im Reiseflug zur Kontrolle von Zeitplan und Restkraftstoff nutzen.',
  },
};

export const AVIATION_GLOSSARY_BY_LOCALE: Record<Locale, Record<string, GlossaryEntry>> = {
  en: EN_GLOSSARY,
  tr: TR_GLOSSARY,
  de: DE_GLOSSARY,
};

export function getGlossaryTerm(term: string, locale: Locale = 'en'): GlossaryEntry | undefined {
  return AVIATION_GLOSSARY_BY_LOCALE[locale]?.[term] ?? EN_GLOSSARY[term];
}

// Backwards-compatible default glossary map
export const AVIATION_GLOSSARY: Record<string, GlossaryEntry> = EN_GLOSSARY;
