import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FEE_SETTINGS,
  calculateTotalFare,
  rankOffers,
  exportToCsv,
  parseCsvOffers,
} from '../public/fareEngine.js';

test('成田LCCは受託手荷物と座席指定を追加するとFSCより高くなるケースを正確に計算できる', () => {
  const lccOffer = {
    id: '1',
    origin: 'NRT',
    destination: 'ICN',
    airline: 'ZIPAIR',
    carrierType: 'LCC',
    baseFare: 21000,
    fuelSurcharge: 0,
    overseasTax: 3200,
    baggageIncluded: false,
    seatIncluded: false,
    isDomestic: false,
  };

  const fscOffer = {
    id: '2',
    origin: 'NRT',
    destination: 'ICN',
    airline: '大韓航空',
    carrierType: 'FSC',
    baseFare: 28000,
    fuelSurcharge: 4000,
    overseasTax: 3200,
    baggageIncluded: true,
    seatIncluded: true,
    isDomestic: false,
  };

  // 手荷物・座席なしならLCCが最安
  const withoutOptions = rankOffers([lccOffer, fscOffer], {
    adults: 1,
    tripType: 'roundtrip',
    includeBaggage: false,
    includeSeat: false,
  });
  assert.equal(withoutOptions[0].id, '1');
  assert.equal(withoutOptions[0].isCheapest, true);
  assert.equal(withoutOptions[1].diffFromCheapest > 0, true);

  // 手荷物・座席あり（往復2区間）にするとFSCが最安に逆転
  const withOptions = rankOffers([lccOffer, fscOffer], {
    adults: 1,
    tripType: 'roundtrip',
    includeBaggage: true,
    includeSeat: true,
  });
  assert.equal(withOptions[0].id, '2');
  assert.equal(withOptions[0].isCheapest, true);
});

test('人数(adults)に応じた総額乗算と手数料内訳が正しい', () => {
  const offer = {
    id: 'kix-1',
    origin: 'KIX',
    destination: 'TPE',
    airline: 'ピーチ',
    carrierType: 'LCC',
    baseFare: 20000,
    fuelSurcharge: 0,
    overseasTax: 2000,
    baggageIncluded: false,
    seatIncluded: false,
  };

  const one = calculateTotalFare(offer, { adults: 1, tripType: 'roundtrip' }, DEFAULT_FEE_SETTINGS);
  const three = calculateTotalFare(offer, { adults: 3, tripType: 'roundtrip' }, DEFAULT_FEE_SETTINGS);

  assert.equal(three.totalPrice, one.totalPrice * 3);
  assert.equal(one.perPerson.jpAirportFee, DEFAULT_FEE_SETTINGS.kixT2Fee);
  assert.equal(one.perPerson.touristTax, DEFAULT_FEE_SETTINGS.intlTouristTax);
});

test('CSVエクスポートとインポートが往復で正しく動作する', () => {
  const ranked = rankOffers([
    {
      id: 'c1',
      origin: 'NRT',
      destination: 'HKG',
      destinationName: '香港',
      airline: 'キャセイ',
      carrierType: 'FSC',
      flightNumber: 'CX501',
      baseFare: 50000,
      fuelSurcharge: 10000,
      overseasTax: 4000,
      baggageIncluded: true,
      seatIncluded: true,
    },
  ]);

  const csv = exportToCsv(ranked);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /CX501/);

  const parsed = parseCsvOffers('origin,destination,airline,carrierType,baseFare,fuelSurcharge\nKIX,ICN,Peach,LCC,15000,0');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].origin, 'KIX');
  assert.equal(parsed[0].baseFare, 15000);
});
