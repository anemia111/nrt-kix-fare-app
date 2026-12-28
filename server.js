import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3000;

// .env ファイルがあれば簡易読み込み
function loadEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}
loadEnvFile();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

// 都市名マスタ（成田・関空発の主要路線）
const DESTINATIONS = {
  ICN: { name: 'ソウル (仁川)', region: 'アジア', isDomestic: false },
  TPE: { name: '台北 (桃園)', region: 'アジア', isDomestic: false },
  HKG: { name: '香港', region: 'アジア', isDomestic: false },
  BKK: { name: 'バンコク', region: 'アジア', isDomestic: false },
  SIN: { name: 'シンガポール', region: 'アジア', isDomestic: false },
  HNL: { name: 'ホノルル', region: 'ハワイ', isDomestic: false },
  LAX: { name: 'ロサンゼルス', region: '北米', isDomestic: false },
  LHR: { name: 'ロンドン', region: '欧州', isDomestic: false },
  CTS: { name: '新千歳 (札幌)', region: '国内', isDomestic: true },
  OKA: { name: '那覇 (沖縄)', region: '国内', isDomestic: true },
};

// リアルなデモ用ベース運賃テンプレート（API未接続時のリアルタイム風シミュレーション用）
const DEMO_TEMPLATES = [
  // NRT <-> ICN
  { origin: 'NRT', destination: 'ICN', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG41', baseFare: 21000, fuelSurcharge: 0, overseasTax: 3200, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '2h 35m' },
  { origin: 'NRT', destination: 'ICN', airline: 'チェジュ航空', carrierType: 'LCC', flightNumber: '7C1101', baseFare: 19800, fuelSurcharge: 4800, overseasTax: 3200, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '2h 40m' },
  { origin: 'NRT', destination: 'ICN', airline: '大韓航空', carrierType: 'FSC', flightNumber: 'KE704', baseFare: 34500, fuelSurcharge: 7800, overseasTax: 3200, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '2h 30m' },
  { origin: 'NRT', destination: 'ICN', airline: 'ANA', carrierType: 'FSC', flightNumber: 'NH861', baseFare: 39000, fuelSurcharge: 8200, overseasTax: 3200, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '2h 35m' },
  // KIX <-> ICN
  { origin: 'KIX', destination: 'ICN', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM001', baseFare: 16500, fuelSurcharge: 0, overseasTax: 3200, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '1h 55m' },
  { origin: 'KIX', destination: 'ICN', airline: 'ジンエアー', carrierType: 'LCC', flightNumber: 'LJ212', baseFare: 17400, fuelSurcharge: 4200, overseasTax: 3200, baggageIncluded: true, seatIncluded: false, stops: 0, duration: '1h 50m' },
  { origin: 'KIX', destination: 'ICN', airline: 'アシアナ航空', carrierType: 'FSC', flightNumber: 'OZ111', baseFare: 29800, fuelSurcharge: 7800, overseasTax: 3200, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '1h 55m' },

  // NRT <-> TPE
  { origin: 'NRT', destination: 'TPE', airline: 'スクート (Scoot)', carrierType: 'LCC', flightNumber: 'TR899', baseFare: 25400, fuelSurcharge: 0, overseasTax: 2400, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '3h 55m' },
  { origin: 'NRT', destination: 'TPE', airline: 'タイガーエア台湾', carrierType: 'LCC', flightNumber: 'IT201', baseFare: 27900, fuelSurcharge: 0, overseasTax: 2400, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '3h 50m' },
  { origin: 'NRT', destination: 'TPE', airline: 'エバー航空', carrierType: 'FSC', flightNumber: 'BR197', baseFare: 44000, fuelSurcharge: 11000, overseasTax: 2400, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '3h 45m' },
  // KIX <-> TPE
  { origin: 'KIX', destination: 'TPE', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM023', baseFare: 22800, fuelSurcharge: 0, overseasTax: 2400, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '3h 10m' },
  { origin: 'KIX', destination: 'TPE', airline: 'スターラックス航空', carrierType: 'FSC', flightNumber: 'JX821', baseFare: 42500, fuelSurcharge: 9800, overseasTax: 2400, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '3h 05m' },

  // NRT / KIX <-> BKK
  { origin: 'NRT', destination: 'BKK', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG51', baseFare: 43000, fuelSurcharge: 0, overseasTax: 3500, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '6h 45m' },
  { origin: 'NRT', destination: 'BKK', airline: 'タイ・エアアジアX', carrierType: 'LCC', flightNumber: 'XJ601', baseFare: 41800, fuelSurcharge: 6500, overseasTax: 3500, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '6h 50m' },
  { origin: 'NRT', destination: 'BKK', airline: 'JAL', carrierType: 'FSC', flightNumber: 'JL707', baseFare: 68000, fuelSurcharge: 28000, overseasTax: 3500, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '6h 35m' },
  { origin: 'KIX', destination: 'BKK', airline: 'タイ・エアアジアX', carrierType: 'LCC', flightNumber: 'XJ611', baseFare: 39500, fuelSurcharge: 6500, overseasTax: 3500, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '6h 25m' },
  { origin: 'KIX', destination: 'BKK', airline: 'タイ国際航空', carrierType: 'FSC', flightNumber: 'TG623', baseFare: 64000, fuelSurcharge: 24000, overseasTax: 3500, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '6h 15m' },

  // NRT / KIX <-> SIN
  { origin: 'NRT', destination: 'SIN', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG53', baseFare: 45000, fuelSurcharge: 0, overseasTax: 6800, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '7h 15m' },
  { origin: 'NRT', destination: 'SIN', airline: 'シンガポール航空', carrierType: 'FSC', flightNumber: 'SQ637', baseFare: 78000, fuelSurcharge: 0, overseasTax: 6800, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '7h 05m' },
  { origin: 'KIX', destination: 'SIN', airline: 'スクート (Scoot)', carrierType: 'LCC', flightNumber: 'TR819', baseFare: 41200, fuelSurcharge: 0, overseasTax: 6800, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '6h 55m' },
  { origin: 'KIX', destination: 'SIN', airline: 'シンガポール航空', carrierType: 'FSC', flightNumber: 'SQ619', baseFare: 74500, fuelSurcharge: 0, overseasTax: 6800, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '6h 50m' },

  // NRT / KIX <-> HNL
  { origin: 'NRT', destination: 'HNL', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG2', baseFare: 58000, fuelSurcharge: 0, overseasTax: 8900, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '7h 20m' },
  { origin: 'NRT', destination: 'HNL', airline: 'ANA', carrierType: 'FSC', flightNumber: 'NH184', baseFare: 92000, fuelSurcharge: 44000, overseasTax: 8900, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '7h 10m' },
  { origin: 'KIX', destination: 'HNL', airline: 'ハワイアン航空', carrierType: 'FSC', flightNumber: 'HA450', baseFare: 88000, fuelSurcharge: 42000, overseasTax: 8900, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '7h 30m' },

  // NRT / KIX <-> HKG
  { origin: 'NRT', destination: 'HKG', airline: '香港エクスプレス', carrierType: 'LCC', flightNumber: 'UO871', baseFare: 26800, fuelSurcharge: 9200, overseasTax: 4100, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '4h 40m' },
  { origin: 'NRT', destination: 'HKG', airline: 'キャセイパシフィック', carrierType: 'FSC', flightNumber: 'CX501', baseFare: 52000, fuelSurcharge: 14000, overseasTax: 4100, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '4h 35m' },
  { origin: 'KIX', destination: 'HKG', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM063', baseFare: 24200, fuelSurcharge: 0, overseasTax: 4100, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '4h 15m' },
  { origin: 'KIX', destination: 'HKG', airline: '香港エクスプレス', carrierType: 'LCC', flightNumber: 'UO687', baseFare: 23500, fuelSurcharge: 9200, overseasTax: 4100, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '4h 10m' },

  // NRT / KIX <-> LAX / LHR
  { origin: 'NRT', destination: 'LAX', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG24', baseFare: 79000, fuelSurcharge: 0, overseasTax: 11500, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '9h 55m' },
  { origin: 'NRT', destination: 'LAX', airline: 'JAL', carrierType: 'FSC', flightNumber: 'JL62', baseFare: 128000, fuelSurcharge: 58000, overseasTax: 11500, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '9h 45m' },
  { origin: 'KIX', destination: 'LAX', airline: 'JAL', carrierType: 'FSC', flightNumber: 'JL60', baseFare: 132000, fuelSurcharge: 58000, overseasTax: 11500, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '10h 15m' },
  { origin: 'NRT', destination: 'LHR', airline: 'JAL', carrierType: 'FSC', flightNumber: 'JL43', baseFare: 158000, fuelSurcharge: 64000, overseasTax: 28000, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '13h 50m' },
  { origin: 'KIX', destination: 'LHR', airline: 'エールフランス (経由)', carrierType: 'FSC', flightNumber: 'AF291', baseFare: 142000, fuelSurcharge: 52000, overseasTax: 28000, baggageIncluded: true, seatIncluded: false, stops: 1, duration: '16h 20m' },

  // 国内線 (CTS, OKA)
  { origin: 'NRT', destination: 'CTS', airline: 'ジェットスター・ジャパン', carrierType: 'LCC', flightNumber: 'GK105', baseFare: 11800, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '1h 45m' },
  { origin: 'NRT', destination: 'CTS', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM563', baseFare: 12400, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '1h 45m' },
  { origin: 'KIX', destination: 'CTS', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM103', baseFare: 11500, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '1h 55m' },
  { origin: 'KIX', destination: 'CTS', airline: 'ANA', carrierType: 'FSC', flightNumber: 'NH1713', baseFare: 24600, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: true, seatIncluded: true, isDomestic: true, stops: 0, duration: '1h 55m' },
  { origin: 'NRT', destination: 'OKA', airline: 'ジェットスター・ジャパン', carrierType: 'LCC', flightNumber: 'GK303', baseFare: 13800, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '2h 55m' },
  { origin: 'KIX', destination: 'OKA', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM213', baseFare: 11900, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '2h 10m' },
];

/**
 * 日付に応じた現実的な価格変動係数（デモモード用）
 */
function getDateMultiplier(departureDate) {
  if (!departureDate) return 1.0;
  const d = new Date(departureDate);
  if (Number.isNaN(d.getTime())) return 1.0;
  const day = d.getDay(); // 0=日, 5=金, 6=土
  let mult = 1.0;
  if (day === 5 || day === 6 || day === 0) mult += 0.14;
  const month = d.getMonth() + 1;
  if (month === 8 || month === 12 || month === 1 || month === 5) mult += 0.18;
  return mult;
}

/**
 * Amadeus API からリアルタイム運賃を取得
 */
async function fetchFromAmadeus(params, credentials) {
  const clientId = credentials.amadeusClientId || process.env.AMADEUS_CLIENT_ID;
  const clientSecret = credentials.amadeusClientSecret || process.env.AMADEUS_CLIENT_SECRET;
  const useProd = credentials.amadeusEnv === 'production' || process.env.AMADEUS_ENV === 'production';
  const baseUrl = useProd ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com';

  if (!clientId || !clientSecret) {
    throw new Error('Amadeus APIのClient ID / Client Secretが設定されていません。');
  }

  // 1. OAuth2 トークン取得
  const tokenRes = await fetch(`${baseUrl}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Amadeus認証エラー (${tokenRes.status}): ${errText}`);
  }
  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;

  const origins = params.origin === 'ALL' ? ['NRT', 'KIX'] : [params.origin];
  const dest = params.destination === 'ALL' ? 'ICN' : params.destination;
  const allOffers = [];

  for (const org of origins) {
    const qs = new URLSearchParams({
      originLocationCode: org,
      destinationLocationCode: dest,
      departureDate: params.departureDate,
      adults: String(params.adults || 1),
      currencyCode: 'JPY',
      max: '10',
    });
    if (params.tripType === 'roundtrip' && params.returnDate) {
      qs.set('returnDate', params.returnDate);
    }

    const searchRes = await fetch(`${baseUrl}/v2/shopping/flight-offers?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!searchRes.ok) {
      const errText = await searchRes.text();
      throw new Error(`Amadeus検索エラー (${searchRes.status}): ${errText}`);
    }
    const data = await searchRes.json();
    const carriersDict = data.dictionaries?.carriers || {};

    for (const item of data.data || []) {
      const itinerary = item.itineraries?.[0];
      const segments = itinerary?.segments || [];
      const firstSeg = segments[0] || {};
      const carrierCode = item.validatingAirlineCodes?.[0] || firstSeg.carrierCode || 'XX';
      const airlineName = carriersDict[carrierCode] || carrierCode;
      const totalApi = Math.round(Number(item.price?.total || 0));
      const baseApi = Math.round(Number(item.price?.base || totalApi * 0.75));
      const taxesApi = Math.max(0, totalApi - baseApi);
      const isLcc = ['MM', 'GK', 'ZG', '7C', 'UO', 'TR', 'IT', 'XJ', 'LJ', 'TW'].includes(carrierCode);

      allOffers.push({
        id: `amadeus-${org}-${item.id}`,
        origin: org,
        destination: dest,
        destinationName: DESTINATIONS[dest]?.name || dest,
        airline: airlineName,
        carrierType: isLcc ? 'LCC' : 'FSC',
        flightNumber: segments.map((s) => `${s.carrierCode}${s.number}`).join(' / '),
        baseFare: Math.round(baseApi / (params.adults || 1)),
        fuelSurcharge: Math.round(taxesApi / (params.adults || 1)),
        overseasTax: 0,
        airportFeeOverride: 0, // Amadeusのtotalに空港税が含まれるため重複計上防止（任意調整可）
        baggageIncluded: !isLcc,
        seatIncluded: !isLcc,
        isDomestic: Boolean(DESTINATIONS[dest]?.isDomestic),
        stops: Math.max(0, segments.length - 1),
        duration: (itinerary?.duration || '').replace('PT', '').toLowerCase(),
        source: 'amadeus-live',
      });
    }
  }

  return allOffers;
}

/**
 * SerpApi (Google Flights) からリアルタイム運賃を取得
 */
async function fetchFromSerpApi(params, credentials) {
  const apiKey = credentials.serpApiKey || process.env.SERPAPI_KEY;
  if (!apiKey) {
    throw new Error('SerpApiのAPIキーが設定されていません。');
  }

  const origins = params.origin === 'ALL' ? ['NRT', 'KIX'] : [params.origin];
  const dest = params.destination === 'ALL' ? 'ICN' : params.destination;
  const allOffers = [];

  for (const org of origins) {
    const qs = new URLSearchParams({
      engine: 'google_flights',
      departure_id: org,
      arrival_id: dest,
      outbound_date: params.departureDate,
      currency: 'JPY',
      hl: 'ja',
      gl: 'jp',
      type: params.tripType === 'roundtrip' ? '1' : '2',
      adults: String(params.adults || 1),
      api_key: apiKey,
    });
    if (params.tripType === 'roundtrip' && params.returnDate) {
      qs.set('return_date', params.returnDate);
    }

    const res = await fetch(`https://serpapi.com/search.json?${qs.toString()}`);
    if (!res.ok) {
      throw new Error(`SerpApi検索エラー (${res.status})`);
    }
    const data = await res.json();
    const flights = [...(data.best_flights || []), ...(data.other_flights || [])];

    flights.slice(0, 12).forEach((f, idx) => {
      const legs = f.flights || [];
      const firstLeg = legs[0] || {};
      const airline = firstLeg.airline || '航空会社';
      const isLcc = /peach|jetstar|zipair|scoot|airasia|jeju|jin|tiger|hk express/i.test(airline);
      const totalPrice = Number(f.price || 0);
      if (!totalPrice) return;

      allOffers.push({
        id: `serp-${org}-${idx}`,
        origin: org,
        destination: dest,
        destinationName: DESTINATIONS[dest]?.name || dest,
        airline,
        carrierType: isLcc ? 'LCC' : 'FSC',
        flightNumber: legs.map((l) => l.flight_number).filter(Boolean).join(' / ') || '-',
        baseFare: Math.round(totalPrice * 0.8),
        fuelSurcharge: Math.round(totalPrice * 0.2),
        overseasTax: 0,
        airportFeeOverride: 0, // Google Flights表示価格には空港諸税込みのため
        baggageIncluded: !isLcc,
        seatIncluded: !isLcc,
        isDomestic: Boolean(DESTINATIONS[dest]?.isDomestic),
        stops: Math.max(0, legs.length - 1),
        duration: f.total_duration ? `${Math.floor(f.total_duration / 60)}h ${f.total_duration % 60}m` : '-',
        source: 'serpapi-live',
      });
    });
  }

  return allOffers;
}

function buildDemoOffers(params) {
  const mult = getDateMultiplier(params.departureDate);
  const tripFactor = params.tripType === 'oneway' ? 0.56 : 1.0;

  return DEMO_TEMPLATES.filter((t) => {
    if (params.origin && params.origin !== 'ALL' && t.origin !== params.origin) return false;
    if (params.destination && params.destination !== 'ALL' && t.destination !== params.destination) {
      return false;
    }
    return true;
  }).map((t, idx) => {
    const destInfo = DESTINATIONS[t.destination] || { name: t.destination, isDomestic: false };
    return {
      ...t,
      id: `demo-${t.origin}-${t.destination}-${idx}`,
      destinationName: destInfo.name,
      isDomestic: Boolean(t.isDomestic || destInfo.isDomestic),
      baseFare: Math.round(t.baseFare * mult * tripFactor),
      fuelSurcharge: Math.round(t.fuelSurcharge * tripFactor),
      overseasTax: Math.round(t.overseasTax * (params.tripType === 'oneway' ? 0.5 : 1)),
      source: 'demo',
    };
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'GET' && url.pathname === '/api/status') {
    return sendJson(res, 200, {
      ok: true,
      hasAmadeusEnv: Boolean(process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET),
      hasSerpApiEnv: Boolean(process.env.SERPAPI_KEY),
      supportedOrigins: ['NRT', 'KIX'],
      destinations: DESTINATIONS,
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/search') {
    try {
      const body = await readJsonBody(req);
      const {
        origin = 'ALL',
        destination = 'ALL',
        departureDate = '',
        returnDate = '',
        adults = 1,
        tripType = 'roundtrip',
        dataSource = 'auto',
        apiConfig = {},
      } = body;

      const params = { origin, destination, departureDate, returnDate, adults, tripType };

      let mode = dataSource;
      if (mode === 'auto') {
        if (apiConfig.amadeusClientId || (process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET)) {
          mode = 'amadeus';
        } else if (apiConfig.serpApiKey || process.env.SERPAPI_KEY) {
          mode = 'serpapi';
        } else {
          mode = 'demo';
        }
      }

      let offers = [];
      if (mode === 'amadeus') {
        offers = await fetchFromAmadeus(params, apiConfig);
      } else if (mode === 'serpapi') {
        offers = await fetchFromSerpApi(params, apiConfig);
      } else {
        offers = buildDemoOffers(params);
      }

      return sendJson(res, 200, {
        ok: true,
        mode,
        fetchedAt: new Date().toISOString(),
        offers,
      });
    } catch (err) {
      return sendJson(res, 400, {
        ok: false,
        error: err.message || '検索処理に失敗しました',
      });
    }
  }

  // 静的ファイル配信
  let filePath = url.pathname === '/' ? '/index.html' : url.pathname;
  const safePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }

  const ext = path.extname(fullPath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`NRT/KIX Fare Compare server running at http://localhost:${PORT}`);
});
