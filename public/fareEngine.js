/**
 * 成田・関空限定 航空券「手数料込み最終支払総額」計算・比較エンジン
 * ブラウザ(ES Module)および Node.js テストの両方から利用可能
 */

export const DEFAULT_FEE_SETTINGS = {
  // 取扱・発券手数料
  agencyFeeFixed: 2200, // 円（1人あたり固定）
  agencyFeeRate: 0, // %（基本運賃に対する割合）
  // 決済手数料（クレジットカード等）
  paymentFeeRate: 3.3, // %（運賃+諸税に対する割合、0も可）
  lccPaymentFeeFixed: 650, // LCC特有の支払手数料（円/1人・1区間相当）
  // 空港施設使用料・保安料（大人1名・出発時標準）
  nrtT1T2Fee: 3160, // 成田 第1・第2ターミナル (PSFC + PSSC)
  nrtT3Fee: 1850, // 成田 第3ターミナル (LCC等)
  kixT1Fee: 3100, // 関空 第1ターミナル
  kixT2Fee: 1930, // 関空 第2ターミナル (LCC等)
  domesticFacilityFee: 440, // 国内線施設使用料目安
  // 国際観光旅客税
  intlTouristTax: 1000, // 国際線出国時 1,000円
  // オプション標準単価（往復/片道の調整はオプション側で行う）
  defaultBaggageFeeLcc: 4500, // LCC受託手荷物目安（1区間あたり）
  defaultSeatFeeLcc: 1200, // LCC座席指定目安（1区間あたり）
};

/**
 * 空港・ターミナルに応じた出発空港使用料を算出
 */
export function getAirportFacilityFee(offer, feeSettings) {
  const s = { ...DEFAULT_FEE_SETTINGS, ...feeSettings };
  if (offer.isDomestic) {
    return s.domesticFacilityFee * (offer.tripType === 'roundtrip' ? 2 : 1);
  }
  const isLcc = offer.carrierType === 'LCC';
  if (offer.origin === 'NRT') {
    return isLcc ? s.nrtT3Fee : s.nrtT1T2Fee;
  }
  if (offer.origin === 'KIX') {
    return isLcc ? s.kixT2Fee : s.kixT1Fee;
  }
  return s.nrtT1T2Fee;
}

/**
 * 1プランあたりの最終支払総額と詳細内訳を計算
 * @param {Object} offer 航空券プラン
 * @param {Object} searchOptions { adults, tripType, includeBaggage, includeSeat }
 * @param {Object} feeSettings 手数料・諸税設定
 */
export function calculateTotalFare(offer, searchOptions = {}, feeSettings = {}) {
  const s = { ...DEFAULT_FEE_SETTINGS, ...feeSettings };
  const adults = Math.max(1, Number(searchOptions.adults) || 1);
  const tripType = searchOptions.tripType || offer.tripType || 'roundtrip';
  const multiplier = tripType === 'roundtrip' && offer.baseFareIsOneWay ? 2 : 1;
  const segments = tripType === 'roundtrip' ? 2 : 1;

  // 1. 基本運賃（1名あたり）
  const baseFarePerPerson = Math.round((Number(offer.baseFare) || 0) * multiplier);

  // 2. 燃油サーチャージ・現地空港税等（1名あたり）
  const fuelSurchargePerPerson = Math.round((Number(offer.fuelSurcharge) || 0) * multiplier);
  const overseasTaxPerPerson = Math.round(Number(offer.overseasTax) || 0);

  // 3. 日本国内空港施設使用料・国際観光旅客税（1名あたり）
  const jpAirportFeePerPerson =
    offer.airportFeeOverride != null
      ? Number(offer.airportFeeOverride)
      : getAirportFacilityFee({ ...offer, tripType }, s);
  const touristTaxPerPerson = offer.isDomestic ? 0 : s.intlTouristTax;

  const taxesAndAirportTotalPerPerson =
    fuelSurchargePerPerson + overseasTaxPerPerson + jpAirportFeePerPerson + touristTaxPerPerson;

  // 4. オプション料金（受託手荷物・座席指定）
  let baggageFeePerPerson = 0;
  if (searchOptions.includeBaggage) {
    if (offer.baggageIncluded) {
      baggageFeePerPerson = 0;
    } else {
      const unitBag =
        offer.baggageFee != null ? Number(offer.baggageFee) : s.defaultBaggageFeeLcc;
      baggageFeePerPerson = unitBag * segments;
    }
  }

  let seatFeePerPerson = 0;
  if (searchOptions.includeSeat) {
    if (offer.seatIncluded) {
      seatFeePerPerson = 0;
    } else {
      const unitSeat = offer.seatFee != null ? Number(offer.seatFee) : s.defaultSeatFeeLcc;
      seatFeePerPerson = unitSeat * segments;
    }
  }

  const optionsFeePerPerson = baggageFeePerPerson + seatFeePerPerson;

  // 5. 取扱手数料・決済手数料
  const agencyFeePerPerson =
    Math.round(s.agencyFeeFixed + baseFarePerPerson * (s.agencyFeeRate / 100));

  const subtotalBeforePayment =
    baseFarePerPerson + taxesAndAirportTotalPerPerson + optionsFeePerPerson + agencyFeePerPerson;

  const lccPayFee = offer.carrierType === 'LCC' ? s.lccPaymentFeeFixed * segments : 0;
  const paymentFeePerPerson = Math.round(
    subtotalBeforePayment * (s.paymentFeeRate / 100) + lccPayFee
  );

  const totalFeesPerPerson = agencyFeePerPerson + paymentFeePerPerson;
  const totalPerPerson = subtotalBeforePayment + paymentFeePerPerson;
  const totalPrice = totalPerPerson * adults;

  return {
    adults,
    tripType,
    perPerson: {
      baseFare: baseFarePerPerson,
      fuelSurcharge: fuelSurchargePerPerson,
      overseasTax: overseasTaxPerPerson,
      jpAirportFee: jpAirportFeePerPerson,
      touristTax: touristTaxPerPerson,
      taxesAndAirportTotal: taxesAndAirportTotalPerPerson,
      baggageFee: baggageFeePerPerson,
      seatFee: seatFeePerPerson,
      optionsFee: optionsFeePerPerson,
      agencyFee: agencyFeePerPerson,
      paymentFee: paymentFeePerPerson,
      totalFees: totalFeesPerPerson,
      total: totalPerPerson,
    },
    totalPrice,
  };
}

/**
 * プラン一覧を「最終支払総額が安い順」にソートし、最安フラグ・差額を付与
 */
export function rankOffers(offers, searchOptions = {}, feeSettings = {}) {
  const calculated = offers.map((offer) => {
    const calc = calculateTotalFare(offer, searchOptions, feeSettings);
    return {
      ...offer,
      calc,
      totalPrice: calc.totalPrice,
      perPersonPrice: calc.perPerson.total,
    };
  });

  calculated.sort((a, b) => a.totalPrice - b.totalPrice);

  const cheapestPrice = calculated.length > 0 ? calculated[0].totalPrice : 0;

  return calculated.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    isCheapest: idx === 0,
    diffFromCheapest: item.totalPrice - cheapestPrice,
  }));
}

/**
 * CSVエクスポート（UTF-8 BOM付き、Excel対応）
 */
export function exportToCsv(rankedOffers) {
  const headers = [
    '順位',
    '出発空港',
    '到着空港',
    '都市名',
    '航空会社',
    '種別',
    '便名/プラン',
    '最終支払総額(円)',
    '1名あたり総額(円)',
    '最安差額(円)',
    '基本運賃(円)',
    '燃油・諸税・空港使用料(円)',
    '手荷物・座席オプション(円)',
    '取扱・決済手数料(円)',
    'データソース',
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = rankedOffers.map((o) => [
    o.rank,
    o.origin,
    o.destination,
    o.destinationName || o.destination,
    o.airline,
    o.carrierType,
    o.flightNumber || o.planName || '',
    o.totalPrice,
    o.perPersonPrice,
    o.diffFromCheapest,
    o.calc.perPerson.baseFare,
    o.calc.perPerson.taxesAndAirportTotal,
    o.calc.perPerson.optionsFee,
    o.calc.perPerson.totalFees,
    o.source || 'demo',
  ]);

  const csvBody = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
  return '\uFEFF' + csvBody;
}

/**
 * CSVインポート用パーサー
 * 必須列: origin, destination, airline, baseFare
 */
export function parseCsvOffers(csvText) {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) return [];

  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const splitLine = (line) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitLine(lines[0]).map((h) => h.toLowerCase());
  const offers = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? '';
    });

    const origin = (row.origin || row['出発空港'] || '').toUpperCase();
    const destination = (row.destination || row['到着空港'] || '').toUpperCase();
    if (!['NRT', 'KIX'].includes(origin) || !destination) continue;

    offers.push({
      id: `csv-${Date.now()}-${i}`,
      origin,
      destination,
      destinationName: row.destinationname || row['都市名'] || destination,
      airline: row.airline || row['航空会社'] || '不明航空',
      carrierType: (row.carriertype || row['種別'] || 'FSC').toUpperCase() === 'LCC' ? 'LCC' : 'FSC',
      flightNumber: row.flightnumber || row['便名'] || 'CSV取込',
      baseFare: Number(row.basefare || row['基本運賃'] || 0),
      fuelSurcharge: Number(row.fuelsurcharge || row['燃油サーチャージ'] || 0),
      overseasTax: Number(row.overseastax || row['現地空港税'] || 0),
      baggageIncluded: String(row.baggageincluded || '').toLowerCase() === 'true',
      seatIncluded: String(row.seatincluded || '').toLowerCase() === 'true',
      isDomestic: String(row.isdomestic || '').toLowerCase() === 'true',
      stops: Number(row.stops || 0),
      duration: row.duration || '-',
      source: 'csv',
    });
  }

  return offers;
}
