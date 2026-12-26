/** Normalized positions use degrees, feet, knots, and Unix seconds. */
export type Contact = {
  hex: string;
  registration: string;
  callsign: string;
  type: string;
  lat: number;
  lon: number;
  altitude: number | null;
  speed: number | null;
  heading: number | null;
  // Live shutter comparison only, in feet per minute.
  verticalRate?: number;
  seen: number;
  positionAt?: number;
  // Optional shutter-time estimate used only for comparison. Never a recorded fix.
  interpolated?: Pick<Fix,'time'|'lat'|'lon'|'altitude'>;
  distance: number;
  passMinutes: number | null;
};

export type Fix = {
  time: number;
  lat: number;
  lon: number;
  altitude: number | null;
  heading: number | null;
};

export type MatchNote = {
 basis:'motion'|'direction'|'size'|'shared'|'shape';
 flight?:{callsign?:string;speed:number;altitude:number;heading:number};
};

export type Aircraft = Partial<Contact> & {
  matchNote?: MatchNote;
  suggested?: boolean;
  radarPick?: boolean;
  timeUnknown?: boolean;
  name: string;
  manufacturer?: string;
  description?: string;
  era?: string;
  engines?: string;
  wiki?: string;
  source?: string;
  image?: string;
  imageCredit?: string;
  imageLicense?: string;
  imageSource?: string;
  nickname?: string;
  story?: string;
  storySource?: string;
  operator?: string;
  route?: { from: string; to: string };
};

export const HOME = { lat: 0, lon: 0, label: "Current location" };

type TypeInfo = { name: string; wiki: string; engines: string; era: string };

/** Design-era facts describe the type, not the age/history of a specific plane. */
export const TYPES: Record<string, TypeInfo> = {
 U2: { name:"Lockheed U-2 Dragon Lady",wiki:"Lockheed_U-2",engines:"1 jet engine",era:"1950s design" },
 A388: { name:"Airbus A380",wiki:"Airbus_A380",engines:"4 turbofans",era:"2000s design" },
 SST: { name:"Supersonic jet",wiki:"Supersonic_transport",engines:"Jet engines",era:"" },
 SR71: { name:"Lockheed SR-71 Blackbird",wiki:"Lockheed_SR-71_Blackbird",engines:"2 jet engines",era:"1960s design" },
 F16: { name:"F-16 Fighting Falcon",wiki:"General_Dynamics_F-16_Fighting_Falcon",engines:"1 jet engine",era:"1970s design" },
 GLID: { name:"Glider",wiki:"Glider_(sailplane)",engines:"",era:"" },
  B25: { name: "North American B-25 Mitchell", wiki: "North_American_B-25_Mitchell", engines: "2 radial piston engines", era: "World War II" },
  B24: { name: "Consolidated B-24 Liberator", wiki: "Consolidated_B-24_Liberator", engines: "4 radial piston engines", era: "World War II" },
  B17: { name: "Boeing B-17 Flying Fortress", wiki: "Boeing_B-17_Flying_Fortress", engines: "4 radial piston engines", era: "World War II" },
  P51: { name: "North American P-51 Mustang", wiki: "North_American_P-51_Mustang", engines: "1 piston engine", era: "World War II" },
  DC3: { name: "Douglas DC-3", wiki: "Douglas_DC-3", engines: "2 radial piston engines", era: "1930s design" },
  C47: { name: "Douglas C-47 Skytrain", wiki: "Douglas_C-47_Skytrain", engines: "2 radial piston engines", era: "World War II" },
  T6: { name: "North American T-6 Texan", wiki: "North_American_T-6_Texan", engines: "1 radial piston engine", era: "1930s design" },
  C172: { name: "Cessna 172 Skyhawk", wiki: "Cessna_172", engines: "1 piston engine", era: "1950s design" },
  C182: { name: "Cessna 182 Skylane", wiki: "Cessna_182_Skylane", engines: "1 piston engine", era: "1950s design" },
  C210: { name: "Cessna 210 Centurion", wiki: "Cessna_210_Centurion", engines: "1 piston engine", era: "1950s design" },
  M20P: { name: "Mooney M20", wiki: "Mooney_M20", engines: "1 piston engine", era: "1950s design" },
  PA28: { name: "Piper PA-28 Cherokee", wiki: "Piper_PA-28_Cherokee", engines: "1 piston engine", era: "1960s design" },
  P28A: { name: "Piper PA-28 Cherokee", wiki: "Piper_PA-28_Cherokee", engines: "1 piston engine", era: "1960s family" },
  P28B: { name: "Piper PA-28 Dakota", wiki: "Piper_PA-28_Cherokee", engines: "1 piston engine", era: "1970s variant" },
  P28R: { name: "Piper PA-28 Arrow", wiki: "Piper_PA-28_Cherokee", engines: "1 piston engine", era: "1960s variant" },
  PA38: { name: "Piper PA-38 Tomahawk", wiki: "Piper_PA-38_Tomahawk", engines: "1 piston engine", era: "1970s design" },
  AA5: { name: "Grumman American AA-5", wiki: "Grumman_American_AA-5", engines: "1 piston engine", era: "1970s family" },
  DA40: { name: "Diamond DA40", wiki: "Diamond_DA40_Diamond_Star", engines: "1 piston engine", era: "1990s design" },
  DA42: { name: "Diamond DA42 Twin Star", wiki: "Diamond_DA42_Twin_Star", engines: "2 piston engines", era: "2000s design" },
  SR22: { name: "Cirrus SR22", wiki: "Cirrus_SR22", engines: "1 piston engine", era: "2000s" },
  C72R: { name: "Cessna 172RG Cutlass", wiki: "Cessna_172", engines: "1 piston engine", era: "1980s variant" },
  C550: { name: "Cessna Citation II", wiki: "Cessna_Citation_II", engines: "2 turbofans", era: "1970s design" },
  C208: { name: "Cessna 208 Caravan", wiki: "Cessna_208_Caravan", engines: "1 turboprop", era: "1980s design" },
  BE20: { name: "Beechcraft Super King Air", wiki: "Beechcraft_Super_King_Air", engines: "2 turboprops", era: "1970s design" },
  C130: { name: "Lockheed C-130 Hercules", wiki: "Lockheed_C-130_Hercules", engines: "4 turboprops", era: "1950s design" },
  C17: { name: "Boeing C-17 Globemaster III", wiki: "Boeing_C-17_Globemaster_III", engines: "4 turbofans", era: "1990s" },
  R44: { name: "Robinson R44", wiki: "Robinson_R44", engines: "1 piston engine", era: "1990s design" },
  B06: { name: "Bell 206 JetRanger", wiki: "Bell_206", engines: "1 turboshaft", era: "1960s family" },
  AS50: { name: "Airbus H125", wiki: "Eurocopter_AS350_Écureuil", engines: "1 turboshaft", era: "AS350 family" },
  H60: { name: "Sikorsky H-60 Black Hawk", wiki: "Sikorsky_UH-60_Black_Hawk", engines: "2 turboshafts", era: "1970s design" },
  AH64: { name: "Boeing AH-64 Apache", wiki: "Boeing_AH-64_Apache", engines: "2 turboshafts", era: "1970s design" },
  A320: { name: "Airbus A320", wiki: "Airbus_A320_family", engines: "2 turbofans", era: "1980s family" },
  A321: { name: "Airbus A321", wiki: "Airbus_A321", engines: "2 turbofans", era: "1990s" },
  A20N: { name: "Airbus A320neo", wiki: "Airbus_A320neo_family", engines: "2 turbofans", era: "2010s" },
  A21N: { name: "Airbus A321neo", wiki: "Airbus_A321neo", engines: "2 turbofans", era: "2010s" },
  BCS3: { name: "Airbus A220-300", wiki: "Airbus_A220", engines: "2 turbofans", era: "2010s" },
  B737: { name: "Boeing 737-700", wiki: "Boeing_737_Next_Generation", engines: "2 turbofans", era: "1990s family" },
  B738: { name: "Boeing 737-800", wiki: "Boeing_737_Next_Generation", engines: "2 turbofans", era: "1990s family" },
  B739: { name: "Boeing 737-900", wiki: "Boeing_737_Next_Generation", engines: "2 turbofans", era: "2000s" },
  B38M: { name: "Boeing 737 MAX 8", wiki: "Boeing_737_MAX", engines: "2 turbofans", era: "2010s" },
  B39M: { name: "Boeing 737 MAX 9", wiki: "Boeing_737_MAX", engines: "2 turbofans", era: "2010s" },
  B752: { name: "Boeing 757", wiki: "Boeing_757", engines: "2 turbofans", era: "1980s" },
  B763: { name: "Boeing 767", wiki: "Boeing_767", engines: "2 turbofans", era: "1980s" },
  B788: { name: "Boeing 787 Dreamliner", wiki: "Boeing_787_Dreamliner", engines: "2 turbofans", era: "2010s" },
  B789: { name: "Boeing 787 Dreamliner", wiki: "Boeing_787_Dreamliner", engines: "2 turbofans", era: "2010s" },
  E175: { name: "Embraer E175", wiki: "Embraer_E-Jet_family", engines: "2 turbofans", era: "2000s" },
  E75L: { name: "Embraer E175", wiki: "Embraer_E-Jet_family", engines: "2 turbofans", era: "2000s" },
  CRJ9: { name: "Bombardier CRJ900", wiki: "Bombardier_CRJ700_series", engines: "2 turbofans", era: "2000s" },
  PC12: { name: "Pilatus PC-12", wiki: "Pilatus_PC-12", engines: "1 turboprop", era: "1990s" },
};

export function typeName(type: string): string {
  const code = type.toUpperCase();
  return code === "HELI" ? "Helicopter" : TYPES[code]?.name || "Aircraft";
}

const radians = Math.PI / 180;
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const validPosition = (lat: unknown, lon: unknown): boolean => finite(lat) && finite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
const heading = (value: number): number => (value % 360 + 360) % 360;

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  if (!validPosition(lat1, lon1) || !validPosition(lat2, lon2)) return Infinity;
  const a = Math.sin((lat2 - lat1) * radians / 2) ** 2
    + Math.cos(lat1 * radians) * Math.cos(lat2 * radians) * Math.sin((lon2 - lon1) * radians / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

/** A short constant-motion estimate, not a filed route or promised flyover. */
export function estimatePass(p: Pick<Contact, "lat" | "lon" | "speed" | "heading" | "seen">, lat: number, lon: number): number | null {
  if (!validPosition(p.lat, p.lon) || !validPosition(lat, lon)
    || !finite(p.speed) || p.speed <= 35 || !finite(p.heading)
    || !finite(p.seen) || p.seen < 0 || p.seen > 40) return null;
  const wrappedLon = ((p.lon - lon + 540) % 360) - 180;
  const x = wrappedLon * 111.32 * Math.cos(lat * radians);
  const y = (p.lat - lat) * 111.32;
  const speed = p.speed * 1.852 / 60;
  const vx = Math.sin(p.heading * radians) * speed;
  const vy = Math.cos(p.heading * radians) * speed;
  const minutes = -(x * vx + y * vy) / (speed * speed);
  const missKm = Math.hypot(x + vx * minutes, y + vy * minutes);
  return minutes >= 0.5 && minutes <= 12 && missKm < 12 ? Math.round(minutes) : null;
}

/** Preserve freshness of cached source snapshots instead of resetting their age. */
export function normalizeContacts(data: any, lat: number, lon: number, includeVerticalRate = true): Contact[] {
  const now = Date.now() / 1000;
  const sourceNow = finite(data?.now) ? (data.now > 1e12 ? data.now / 1000 : data.now) : now;
  const sourceAge = Math.max(0, now - sourceNow);
  const rows = Array.isArray(data?.ac) ? data.ac : Array.isArray(data?.aircraft) ? data.aircraft : [];
  const result: Contact[] = [];
  for (const raw of rows) {
    if (!raw || raw.alt_baro==="ground" || typeof raw.hex !== "string" || !/^[a-f0-9]{6}$/i.test(raw.hex) || !validPosition(raw.lat, raw.lon)) continue;
    const positionAge = finite(raw.seen_pos) ? raw.seen_pos : finite(raw.seen) ? raw.seen : 0;
    const seen = sourceAge + Math.max(0, positionAge);
    if (seen > 120) continue;
    const p: Contact = {
      hex: raw.hex.toLowerCase(),
      registration: typeof raw.r === "string" && /^[a-z0-9-]{1,12}$/i.test(raw.r.trim()) ? raw.r.trim() : "",
      callsign: typeof raw.flight === "string" && /^[a-z0-9-]{1,12}$/i.test(raw.flight.trim()) ? raw.flight.trim() : "",
      type: typeof raw.t === "string" && /^[a-z0-9]{1,6}$/i.test(raw.t.trim()) ? raw.t.trim().toUpperCase() : "",
      lat: raw.lat,
      lon: raw.lon,
      altitude: finite(raw.alt_geom) ? raw.alt_geom : finite(raw.alt_baro) ? raw.alt_baro : null,
      speed: finite(raw.gs) && raw.gs >= 0 ? raw.gs : null,
      heading: finite(raw.track) ? heading(raw.track) : null,
      seen,
      positionAt: sourceNow - Math.max(0, positionAge),
      distance: distanceKm(lat, lon, raw.lat, raw.lon),
      passMinutes: null,
    };
    // Prefer the rate corresponding to the altitude source when both exist.
    const rate = finite(raw.alt_geom) ? raw.geom_rate ?? raw.baro_rate : raw.baro_rate ?? raw.geom_rate;
    if (includeVerticalRate && p.altitude != null && finite(rate) && Math.abs(rate) <= 6000
      && finite(data.now) && sourceNow <= now + 5 && seen <= 30 && positionAge >= 0
      && (finite(raw.seen_pos) || finite(raw.seen))) p.verticalRate = rate;
    p.passMinutes = estimatePass(p, lat, lon);
    result.push(p);
  }
  return result.sort((a, b) => a.distance - b.distance);
}

/** readsb trace rows: relative seconds, lat, lon, altitude feet, speed, track. */
export function parseTrace(data: any): Fix[] {
  if (!finite(data?.timestamp) || !Array.isArray(data?.trace)) return [];
  const epoch = data.timestamp > 1e12 ? data.timestamp / 1000 : data.timestamp;
  const byTime = new Map<number, Fix>();
  for (const row of data.trace) {
    if (!Array.isArray(row) || !finite(row[0]) || !validPosition(row[1], row[2])) continue;
    const time = epoch + row[0];
    if (!finite(time) || time <= 0) continue;
    byTime.set(time, {
      time, lat: row[1], lon: row[2],
      altitude: finite(row[3]) ? row[3] : null,
      heading: finite(row[5]) ? heading(row[5]) : null,
    });
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time).slice(-1000);
}

/** Sample sorted fixes; a long observation gap holds the nearest real fix. */
export function sampleTrack(fixes: Fix[], time: number): Fix | null {
  if (!fixes.length || !finite(time)) return null;
  if (time <= fixes[0].time) return fixes[0];
  if (time >= fixes[fixes.length - 1].time) return fixes[fixes.length - 1];
  const index = fixes.findIndex(p => p.time >= time);
  const a = fixes[index - 1], b = fixes[index];
  if (b.time === a.time) return b;
  if (b.time - a.time > 180) return time - a.time <= b.time - time ? a : b;
  const fraction = (time - a.time) / (b.time - a.time);
  const arc = (start: number, end: number) => ((end - start + 540) % 360) - 180;
  return {
    time,
    lat: a.lat + (b.lat - a.lat) * fraction,
    lon: ((a.lon + arc(a.lon, b.lon) * fraction + 540) % 360) - 180,
    altitude: a.altitude !== null && b.altitude !== null ? a.altitude + (b.altitude - a.altitude) * fraction : a.altitude ?? b.altitude,
    heading: a.heading !== null && b.heading !== null ? heading(a.heading + arc(a.heading, b.heading) * fraction) : a.heading ?? b.heading,
  };
}

export function clean(html: string): string {
  const entities: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
  return html.replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (whole, entity: string) => {
      if (entity[0] !== "#") return entities[entity.toLowerCase()] ?? whole;
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }).replace(/\s+/g, " ").trim();
}

export type LocalEvent = { title: string; location: string; date: string; url: string };

/** Read only the explicit dates/titles/links published in CAF's event listing. */
export function parseEvents(html: string): LocalEvent[] {
  const months: Record<string, string> = { January: "01", February: "02", March: "03", April: "04", May: "05", June: "06", July: "07", August: "08", September: "09", October: "10", November: "11", December: "12" };
  const events: LocalEvent[] = [];
  const seen = new Set<string>();
  for (const block of html.split(/class=["']calendar_row["']/).slice(1)) {
    const title = block.match(/<h2>\s*<a\s+href=["'](\/events\/\d+)["'][^>]*>([\s\S]*?)<\/a>/i);
    const place = block.match(/class=["']location["'][^>]*>([\s\S]*?)<\/div>/i);
    const date = block.match(/\*\*([A-Za-z]+)\s+(\d{1,2})(?:\s*[–-]\s*\d{1,2})?,\s*(20\d\d)\*\*/);
    if (!title || !place || !date || !months[date[1]]) continue;
    const location = clean(place[1]);
    if (!/\b(?:Georgetown|Burnet|San Marcos|Austin|Temple|Killeen|Taylor|Salado)\b/i.test(location)
      || !/\b(?:TX|Texas)\b/i.test(location)) continue;
    const iso = `${date[3]}-${months[date[1]]}-${date[2].padStart(2, "0")}`;
    const parsed = new Date(`${iso}T12:00:00Z`);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso || seen.has(title[1])) continue;
    seen.add(title[1]);
    events.push({ title: clean(title[2]), location, date: iso, url: `https://commemorativeairforce.org${title[1]}` });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

// Snap the centre to a broad grid. The phone position never goes in this URL.
export function openSkyBox(lat:number,lon:number){
 const center=Math.round(lat*10)/10,meridian=Math.round(lon*10)/10;
 const wide=Math.min(1.5,.05+.42/Math.max(.01,Math.cos(center*Math.PI/180)));
 return new URLSearchParams({lamin:Math.max(-90,center-.47).toFixed(2),lamax:Math.min(90,center+.47).toFixed(2),lomin:Math.max(-180,meridian-wide).toFixed(2),lomax:Math.min(180,meridian+wide).toFixed(2)});
}

export function openSkyReports(data:{time?:number;states?:unknown}){
 const now=data?.time;
 if(!finite(now)||!(data.states===null||Array.isArray(data.states)))throw Error("Invalid aircraft snapshot");
 const ac=(data.states??[]).flatMap(row=>{
  if(!Array.isArray(row)||row[8]!==false||!finite(row[3])||row[3]>now+5||!validPosition(row[6],row[5]))return [];
  const meters=finite(row[13])?row[13]:row[7];
  return [{hex:row[0],flight:row[1],t:row[17]===8?'HELI':'',lat:row[6],lon:row[5],
   alt_geom:finite(meters)?meters/.3048:null,gs:finite(row[9])?row[9]/.514444:null,
   geom_rate:finite(row[11])?row[11]*60/.3048:null,
   track:row[10],seen_pos:Math.max(0,now-row[3])}];
 });
 return {now,ac};
}
