// 静的ホスティング（GitHub Pages 等）向けのクライアントサイド・デモ運賃データ

const DESTINATIONS = {
  ICN: { name: 'ソウル (仁川)', isDomestic: false },
  TPE: { name: '台北 (桃園)', isDomestic: false },
  HKG: { name: '香港', isDomestic: false },
  BKK: { name: 'バンコク', isDomestic: false },
  SIN: { name: 'シンガポール', isDomestic: false },
  HNL: { name: 'ホノルル', isDomestic: false },
  LAX: { name: 'ロサンゼルス', isDomestic: false },
  LHR: { name: 'ロンドン', isDomestic: false },
  CTS: { name: '新千歳 (札幌)', isDomestic: true },
  OKA: { name: '那覇 (沖縄)', isDomestic: true },
};

const DEMO_TEMPLATES = [
  { origin: 'NRT', destination: 'ICN', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG41', baseFare: 21000, fuelSurcharge: 0, overseasTax: 3200, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '2h 35m' },
  { origin: 'NRT', destination: 'ICN', airline: 'チェジュ航空', carrierType: 'LCC', flightNumber: '7C1101', baseFare: 19800, fuelSurcharge: 4800, overseasTax: 3200, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '2h 40m' },
  { origin: 'NRT', destination: 'ICN', airline: '大韓航空', carrierType: 'FSC', flightNumber: 'KE704', baseFare: 34500, fuelSurcharge: 7800, overseasTax: 3200, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '2h 30m' },
  { origin: 'NRT', destination: 'ICN', airline: 'ANA', carrierType: 'FSC', flightNumber: 'NH861', baseFare: 39000, fuelSurcharge: 8200, overseasTax: 3200, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '2h 35m' },
  { origin: 'KIX', destination: 'ICN', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM001', baseFare: 16500, fuelSurcharge: 0, overseasTax: 3200, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '1h 55m' },
  { origin: 'KIX', destination: 'ICN', airline: 'ジンエアー', carrierType: 'LCC', flightNumber: 'LJ212', baseFare: 17400, fuelSurcharge: 4200, overseasTax: 3200, baggageIncluded: true, seatIncluded: false, stops: 0, duration: '1h 50m' },
  { origin: 'KIX', destination: 'ICN', airline: 'アシアナ航空', carrierType: 'FSC', flightNumber: 'OZ111', baseFare: 29800, fuelSurcharge: 7800, overseasTax: 3200, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '1h 55m' },
  { origin: 'NRT', destination: 'TPE', airline: 'スクート (Scoot)', carrierType: 'LCC', flightNumber: 'TR899', baseFare: 25400, fuelSurcharge: 0, overseasTax: 2400, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '3h 55m' },
  { origin: 'NRT', destination: 'TPE', airline: 'タイガーエア台湾', carrierType: 'LCC', flightNumber: 'IT201', baseFare: 27900, fuelSurcharge: 0, overseasTax: 2400, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '3h 50m' },
  { origin: 'NRT', destination: 'TPE', airline: 'エバー航空', carrierType: 'FSC', flightNumber: 'BR197', baseFare: 44000, fuelSurcharge: 11000, overseasTax: 2400, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '3h 45m' },
  { origin: 'KIX', destination: 'TPE', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM023', baseFare: 22800, fuelSurcharge: 0, overseasTax: 2400, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '3h 10m' },
  { origin: 'KIX', destination: 'TPE', airline: 'スターラックス航空', carrierType: 'FSC', flightNumber: 'JX821', baseFare: 42500, fuelSurcharge: 9800, overseasTax: 2400, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '3h 05m' },
  { origin: 'NRT', destination: 'BKK', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG51', baseFare: 43000, fuelSurcharge: 0, overseasTax: 3500, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '6h 45m' },
  { origin: 'NRT', destination: 'BKK', airline: 'タイ・エアアジアX', carrierType: 'LCC', flightNumber: 'XJ601', baseFare: 41800, fuelSurcharge: 6500, overseasTax: 3500, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '6h 50m' },
  { origin: 'NRT', destination: 'BKK', airline: 'JAL', carrierType: 'FSC', flightNumber: 'JL707', baseFare: 68000, fuelSurcharge: 28000, overseasTax: 3500, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '6h 35m' },
  { origin: 'KIX', destination: 'BKK', airline: 'タイ・エアアジアX', carrierType: 'LCC', flightNumber: 'XJ611', baseFare: 39500, fuelSurcharge: 6500, overseasTax: 3500, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '6h 25m' },
  { origin: 'KIX', destination: 'BKK', airline: 'タイ国際航空', carrierType: 'FSC', flightNumber: 'TG623', baseFare: 64000, fuelSurcharge: 24000, overseasTax: 3500, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '6h 15m' },
  { origin: 'NRT', destination: 'SIN', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG53', baseFare: 45000, fuelSurcharge: 0, overseasTax: 6800, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '7h 15m' },
  { origin: 'NRT', destination: 'SIN', airline: 'シンガポール航空', carrierType: 'FSC', flightNumber: 'SQ637', baseFare: 78000, fuelSurcharge: 0, overseasTax: 6800, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '7h 05m' },
  { origin: 'KIX', destination: 'SIN', airline: 'スクート (Scoot)', carrierType: 'LCC', flightNumber: 'TR819', baseFare: 41200, fuelSurcharge: 0, overseasTax: 6800, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '6h 55m' },
  { origin: 'KIX', destination: 'SIN', airline: 'シンガポール航空', carrierType: 'FSC', flightNumber: 'SQ619', baseFare: 74500, fuelSurcharge: 0, overseasTax: 6800, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '6h 50m' },
  { origin: 'NRT', destination: 'HNL', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG2', baseFare: 58000, fuelSurcharge: 0, overseasTax: 8900, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '7h 20m' },
  { origin: 'NRT', destination: 'HNL', airline: 'ANA', carrierType: 'FSC', flightNumber: 'NH184', baseFare: 92000, fuelSurcharge: 44000, overseasTax: 8900, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '7h 10m' },
  { origin: 'KIX', destination: 'HNL', airline: 'ハワイアン航空', carrierType: 'FSC', flightNumber: 'HA450', baseFare: 88000, fuelSurcharge: 42000, overseasTax: 8900, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '7h 30m' },
  { origin: 'NRT', destination: 'HKG', airline: '香港エクスプレス', carrierType: 'LCC', flightNumber: 'UO871', baseFare: 26800, fuelSurcharge: 9200, overseasTax: 4100, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '4h 40m' },
  { origin: 'NRT', destination: 'HKG', airline: 'キャセイパシフィック', carrierType: 'FSC', flightNumber: 'CX501', baseFare: 52000, fuelSurcharge: 14000, overseasTax: 4100, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '4h 35m' },
  { origin: 'KIX', destination: 'HKG', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM063', baseFare: 24200, fuelSurcharge: 0, overseasTax: 4100, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '4h 15m' },
  { origin: 'KIX', destination: 'HKG', airline: '香港エクスプレス', carrierType: 'LCC', flightNumber: 'UO687', baseFare: 23500, fuelSurcharge: 9200, overseasTax: 4100, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '4h 10m' },
  { origin: 'NRT', destination: 'LAX', airline: 'ZIPAIR Tokyo', carrierType: 'LCC', flightNumber: 'ZG24', baseFare: 79000, fuelSurcharge: 0, overseasTax: 11500, baggageIncluded: false, seatIncluded: false, stops: 0, duration: '9h 55m' },
  { origin: 'NRT', destination: 'LAX', airline: 'JAL', carrierType: 'FSC', flightNumber: 'JL62', baseFare: 128000, fuelSurcharge: 58000, overseasTax: 11500, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '9h 45m' },
  { origin: 'KIX', destination: 'LAX', airline: 'JAL', carrierType: 'FSC', flightNumber: 'JL60', baseFare: 132000, fuelSurcharge: 58000, overseasTax: 11500, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '10h 15m' },
  { origin: 'NRT', destination: 'LHR', airline: 'JAL', carrierType: 'FSC', flightNumber: 'JL43', baseFare: 158000, fuelSurcharge: 64000, overseasTax: 28000, baggageIncluded: true, seatIncluded: true, stops: 0, duration: '13h 50m' },
  { origin: 'KIX', destination: 'LHR', airline: 'エールフランス (経由)', carrierType: 'FSC', flightNumber: 'AF291', baseFare: 142000, fuelSurcharge: 52000, overseasTax: 28000, baggageIncluded: true, seatIncluded: false, stops: 1, duration: '16h 20m' },
  { origin: 'NRT', destination: 'CTS', airline: 'ジェットスター・ジャパン', carrierType: 'LCC', flightNumber: 'GK105', baseFare: 11800, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '1h 45m' },
  { origin: 'NRT', destination: 'CTS', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM563', baseFare: 12400, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '1h 45m' },
  { origin: 'KIX', destination: 'CTS', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM103', baseFare: 11500, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '1h 55m' },
  { origin: 'KIX', destination: 'CTS', airline: 'ANA', carrierType: 'FSC', flightNumber: 'NH1713', baseFare: 24600, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: true, seatIncluded: true, isDomestic: true, stops: 0, duration: '1h 55m' },
  { origin: 'NRT', destination: 'OKA', airline: 'ジェットスター・ジャパン', carrierType: 'LCC', flightNumber: 'GK303', baseFare: 13800, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '2h 55m' },
  { origin: 'KIX', destination: 'OKA', airline: 'ピーチ (Peach)', carrierType: 'LCC', flightNumber: 'MM213', baseFare: 11900, fuelSurcharge: 0, overseasTax: 0, baggageIncluded: false, seatIncluded: false, isDomestic: true, stops: 0, duration: '2h 10m' },
];

export function buildClientDemoOffers(params) {
  let mult = 1.0;
  if (params.departureDate) {
    const d = new Date(params.departureDate);
    if (!Number.isNaN(d.getTime())) {
      const day = d.getDay();
      if (day === 5 || day === 6 || day === 0) mult += 0.14;
      const month = d.getMonth() + 1;
      if (month === 8 || month === 12 || month === 1 || month === 5) mult += 0.18;
    }
  }
  const tripFactor = params.tripType === 'oneway' ? 0.56 : 1.0;

  return DEMO_TEMPLATES.filter((t) => {
    if (params.origin && params.origin !== 'ALL' && t.origin !== params.origin) return false;
    if (params.destination && params.destination !== 'ALL' && t.destination !== params.destination) return false;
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
