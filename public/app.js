import {
  DEFAULT_FEE_SETTINGS,
  rankOffers,
  exportToCsv,
  parseCsvOffers,
} from './fareEngine.js';
import { buildClientDemoOffers } from './demoData.js';

const STORAGE_FEES_KEY = 'nrt_kix_fee_settings_v1';
const STORAGE_CUSTOM_KEY = 'nrt_kix_custom_offers_v1';

const state = {
  rawOffers: [],
  customOffers: loadJson(STORAGE_CUSTOM_KEY, []),
  feeSettings: { ...DEFAULT_FEE_SETTINGS, ...loadJson(STORAGE_FEES_KEY, {}) },
  apiConfig: {
    dataSource: 'auto',
    amadeusClientId: '',
    amadeusClientSecret: '',
    amadeusEnv: 'test',
    serpApiKey: '',
  },
  carrierFilter: 'ALL',
  viewMode: 'list', // 'list' | 'matrix'
  lastMode: 'demo',
  fetchedAt: null,
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function formatYen(amount) {
  return `¥${Math.round(Number(amount) || 0).toLocaleString('ja-JP')}`;
}

function initDefaultDates() {
  const dep = document.getElementById('departureDate');
  const ret = document.getElementById('returnDate');
  const now = new Date();
  const d1 = new Date(now.getTime() + 14 * 86400000);
  const d2 = new Date(now.getTime() + 18 * 86400000);
  dep.value = d1.toISOString().slice(0, 10);
  ret.value = d2.toISOString().slice(0, 10);
}

function getSearchOptions() {
  return {
    origin: document.getElementById('originSelect').value,
    destination: document.getElementById('destSelect').value,
    tripType: document.getElementById('tripTypeSelect').value,
    departureDate: document.getElementById('departureDate').value,
    returnDate: document.getElementById('returnDate').value,
    adults: Number(document.getElementById('adultsInput').value) || 1,
    includeBaggage: document.getElementById('toggleBaggage').checked,
    includeSeat: document.getElementById('toggleSeat').checked,
  };
}

async function fetchOffers() {
  const opts = getSearchOptions();
  const btn = document.getElementById('btnSearch');
  btn.disabled = true;
  btn.textContent = '取得中...';

  try {
    const res = await fetch('./api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...opts,
        dataSource: state.apiConfig.dataSource,
        apiConfig: state.apiConfig,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error('STATIC_FALLBACK');
    }
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.error || '検索に失敗しました');
    }

    state.rawOffers = data.offers || [];
    state.lastMode = data.mode || 'demo';
    state.fetchedAt = data.fetchedAt;
    updateModeBadge();
    render();
  } catch (err) {
    if (err.message === 'STATIC_FALLBACK' || err.name === 'TypeError') {
      // GitHub Pages 等の静的ホスティング環境ではクライアント側デモデータで動作
      state.rawOffers = buildClientDemoOffers(opts);
      state.lastMode = 'demo';
      state.fetchedAt = new Date().toISOString();
      updateModeBadge();
      render();
    } else {
      alert(`取得エラー: ${err.message}`);
    }
  } finally {
    btn.disabled = false;
    btn.textContent = '最新運賃を取得・比較';
  }
}

function updateModeBadge() {
  const badge = document.getElementById('modeBadge');
  if (state.lastMode === 'amadeus' || state.lastMode === 'serpapi') {
    badge.className = 'status-pill status-live';
    badge.textContent = `リアルタイムAPI (${state.lastMode.toUpperCase()})`;
  } else {
    badge.className = 'status-pill status-demo';
    badge.textContent = 'デモデータ稼働中';
  }
}

function getFilteredAndRankedOffers() {
  const opts = getSearchOptions();
  const combined = [...state.rawOffers, ...state.customOffers].filter((o) => {
    if (opts.origin !== 'ALL' && o.origin !== opts.origin) return false;
    if (opts.destination !== 'ALL' && o.destination !== opts.destination) return false;
    if (state.carrierFilter !== 'ALL' && o.carrierType !== state.carrierFilter) return false;
    return true;
  });
  return rankOffers(combined, opts, state.feeSettings);
}

function render() {
  const ranked = getFilteredAndRankedOffers();
  renderSummary(ranked);
  const container = document.getElementById('resultsContainer');

  if (ranked.length === 0) {
    container.innerHTML = `<div class="empty-state">条件に一致するプランがありません。空港や航空会社フィルタを変更してください。</div>`;
    return;
  }

  if (state.viewMode === 'matrix') {
    renderMatrix(container, ranked);
  } else {
    renderList(container, ranked);
  }
}

function renderSummary(ranked) {
  const el = document.getElementById('summaryStats');
  if (ranked.length === 0) {
    el.innerHTML = '';
    return;
  }
  const best = ranked[0];
  const nrtBest = ranked.find((o) => o.origin === 'NRT');
  const kixBest = ranked.find((o) => o.origin === 'KIX');
  const timeStr = state.fetchedAt ? new Date(state.fetchedAt).toLocaleTimeString('ja-JP') : '-';

  el.innerHTML = `
    <div class="stat-chip">最安総額: <strong>${formatYen(best.totalPrice)}</strong> (${best.origin}→${best.destination} / ${best.airline})</div>
    ${nrtBest ? `<div class="stat-chip">成田最安: <strong>${formatYen(nrtBest.totalPrice)}</strong></div>` : ''}
    ${kixBest ? `<div class="stat-chip">関空最安: <strong>${formatYen(kixBest.totalPrice)}</strong></div>` : ''}
    <div class="stat-chip">対象プラン: <strong>${ranked.length}件</strong> / 更新: ${timeStr}</div>
  `;
}

function renderList(container, ranked) {
  const html = ranked
    .map((o) => {
      const p = o.calc.perPerson;
      const airportCls = o.origin === 'NRT' ? 'airport-NRT' : 'airport-KIX';
      return `
      <article class="offer-card ${o.isCheapest ? 'is-cheapest' : ''}">
        <div>
          <div class="offer-route">
            <span class="airport-tag ${airportCls}">${o.origin}</span>
            <span>→</span>
            <strong>${o.destinationName || o.destination} (${o.destination})</strong>
            <span class="carrier-tag">${o.carrierType}</span>
            ${o.isCheapest ? '<span class="best-badge">★ 最安 BEST</span>' : ''}
          </div>
          <div class="airline-name">${o.airline}</div>
          <div class="flight-meta">
            便名: ${o.flightNumber || '-'} ・ 所要: ${o.duration || '-'} ・ ${o.stops === 0 ? '直行便' : `乗継 ${o.stops}回`}
            ${o.source === 'custom' || o.source === 'csv' ? `・ [${o.source.toUpperCase()}]` : ''}
          </div>
        </div>

        <div class="breakdown-grid">
          <div class="bd-row"><span class="bd-label">基本運賃</span><span class="bd-val">${formatYen(p.baseFare)}</span></div>
          <div class="bd-row"><span class="bd-label">燃油・現地税</span><span class="bd-val">${formatYen(p.fuelSurcharge + p.overseasTax)}</span></div>
          <div class="bd-row"><span class="bd-label">空港使用料・観光税</span><span class="bd-val">${formatYen(p.jpAirportFee + p.touristTax)}</span></div>
          <div class="bd-row"><span class="bd-label">手荷物・座席</span><span class="bd-val">${formatYen(p.optionsFee)}</span></div>
          <div class="bd-row"><span class="bd-label">取扱・決済手数料</span><span class="bd-val">${formatYen(p.totalFees)}</span></div>
          <div class="bd-row"><span class="bd-label">1名あたり計</span><span class="bd-val">${formatYen(p.total)}</span></div>
        </div>

        <div class="price-col">
          <div>
            <div class="total-label">最終支払総額 (${o.calc.adults}名・税込手数料込)</div>
            <div class="total-price">${formatYen(o.totalPrice)}</div>
            <div class="per-person-note">1名あたり ${formatYen(o.perPersonPrice)}</div>
          </div>
          ${
            o.isCheapest
              ? '<span class="best-badge">最安プラン</span>'
              : `<span class="diff-badge">最安より +${formatYen(o.diffFromCheapest)}</span>`
          }
        </div>
      </article>`;
    })
    .join('');

  container.innerHTML = `<div class="offer-list">${html}</div>`;
}

function renderMatrix(container, ranked) {
  const byDest = new Map();
  for (const o of ranked) {
    if (!byDest.has(o.destination)) {
      byDest.set(o.destination, {
        destination: o.destination,
        name: o.destinationName || o.destination,
        NRT: null,
        KIX: null,
      });
    }
    const row = byDest.get(o.destination);
    if (!row[o.origin] || o.totalPrice < row[o.origin].totalPrice) {
      row[o.origin] = o;
    }
  }

  const rowsHtml = Array.from(byDest.values())
    .map((r) => {
      const nrtPrice = r.NRT?.totalPrice ?? Infinity;
      const kixPrice = r.KIX?.totalPrice ?? Infinity;
      const nrtWin = r.NRT && nrtPrice <= kixPrice;
      const kixWin = r.KIX && kixPrice <= nrtPrice;

      const renderCell = (offer, isWin) => {
        if (!offer) return '<td class="matrix-sub">該当なし</td>';
        return `
          <td class="${isWin ? 'matrix-cell-best' : ''}">
            <div class="matrix-price">${formatYen(offer.totalPrice)}</div>
            <div class="matrix-sub">${offer.airline} (${offer.carrierType}) / 手数料込</div>
          </td>
        `;
      };

      const diffText =
        r.NRT && r.KIX
          ? nrtPrice === kixPrice
            ? '同額'
            : `${nrtPrice < kixPrice ? '成田' : '関空'}が ${formatYen(Math.abs(nrtPrice - kixPrice))} 安い`
          : '-';

      return `
        <tr>
          <td><strong>${r.name}</strong><div class="matrix-sub">${r.destination}</div></td>
          ${renderCell(r.NRT, nrtWin)}
          ${renderCell(r.KIX, kixWin)}
          <td><strong>${diffText}</strong></td>
        </tr>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="matrix-wrap">
      <table class="matrix-table">
        <thead>
          <tr>
            <th>目的地</th>
            <th>成田 (NRT) 最安総額</th>
            <th>関空 (KIX) 最安総額</th>
            <th>成田 vs 関空 差額</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

function populateFeeModal() {
  for (const key of Object.keys(DEFAULT_FEE_SETTINGS)) {
    const input = document.getElementById(key);
    if (input) input.value = state.feeSettings[key];
  }
}

function bindEvents() {
  document.getElementById('searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    fetchOffers();
  });

  document.getElementById('tripTypeSelect').addEventListener('change', (e) => {
    document.getElementById('returnDateField').style.display =
      e.target.value === 'roundtrip' ? 'flex' : 'none';
    fetchOffers();
  });

  ['originSelect', 'destSelect', 'adultsInput', 'toggleBaggage', 'toggleSeat'].forEach((id) => {
    document.getElementById(id).addEventListener('change', render);
  });

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.carrierFilter = btn.dataset.carrier;
      render();
    });
  });

  document.getElementById('tabListView').addEventListener('click', () => {
    state.viewMode = 'list';
    document.getElementById('tabListView').classList.add('active');
    document.getElementById('tabMatrixView').classList.remove('active');
    render();
  });

  document.getElementById('tabMatrixView').addEventListener('click', () => {
    state.viewMode = 'matrix';
    document.getElementById('tabMatrixView').classList.add('active');
    document.getElementById('tabListView').classList.remove('active');
    render();
  });

  // モーダル開閉
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => document.getElementById(btn.dataset.close).close());
  });

  document.getElementById('btnOpenFeeModal').addEventListener('click', () => {
    populateFeeModal();
    document.getElementById('feeModal').showModal();
  });

  document.getElementById('btnResetFees').addEventListener('click', () => {
    state.feeSettings = { ...DEFAULT_FEE_SETTINGS };
    localStorage.setItem(STORAGE_FEES_KEY, JSON.stringify(state.feeSettings));
    populateFeeModal();
    render();
  });

  document.getElementById('feeForm').addEventListener('submit', () => {
    const next = { ...state.feeSettings };
    for (const key of Object.keys(DEFAULT_FEE_SETTINGS)) {
      const input = document.getElementById(key);
      if (input) next[key] = Number(input.value) || 0;
    }
    state.feeSettings = next;
    localStorage.setItem(STORAGE_FEES_KEY, JSON.stringify(next));
    render();
  });

  document.getElementById('btnOpenApiModal').addEventListener('click', () => {
    document.getElementById('dataSourceSelect').value = state.apiConfig.dataSource;
    document.getElementById('amadeusClientId').value = state.apiConfig.amadeusClientId;
    document.getElementById('amadeusClientSecret').value = state.apiConfig.amadeusClientSecret;
    document.getElementById('amadeusEnv').value = state.apiConfig.amadeusEnv;
    document.getElementById('serpApiKey').value = state.apiConfig.serpApiKey;
    document.getElementById('apiModal').showModal();
  });

  document.getElementById('apiForm').addEventListener('submit', () => {
    state.apiConfig = {
      dataSource: document.getElementById('dataSourceSelect').value,
      amadeusClientId: document.getElementById('amadeusClientId').value.trim(),
      amadeusClientSecret: document.getElementById('amadeusClientSecret').value.trim(),
      amadeusEnv: document.getElementById('amadeusEnv').value,
      serpApiKey: document.getElementById('serpApiKey').value.trim(),
    };
    fetchOffers();
  });

  document.getElementById('btnAddCustom').addEventListener('click', () => {
    document.getElementById('customModal').showModal();
  });

  document.getElementById('customForm').addEventListener('submit', () => {
    const dest = document.getElementById('cDest').value.trim().toUpperCase();
    const offer = {
      id: `custom-${Date.now()}`,
      origin: document.getElementById('cOrigin').value,
      destination: dest,
      destinationName: dest,
      airline: document.getElementById('cAirline').value.trim(),
      carrierType: document.getElementById('cCarrierType').value,
      flightNumber: document.getElementById('cFlightNo').value.trim() || '手入力',
      baseFare: Number(document.getElementById('cBaseFare').value) || 0,
      fuelSurcharge: Number(document.getElementById('cFuel').value) || 0,
      overseasTax: Number(document.getElementById('cTax').value) || 0,
      baggageIncluded: document.getElementById('cCarrierType').value === 'FSC',
      seatIncluded: document.getElementById('cCarrierType').value === 'FSC',
      isDomestic: ['CTS', 'OKA', 'HND', 'ITM', 'FUK'].includes(dest),
      stops: 0,
      duration: '-',
      source: 'custom',
    };
    state.customOffers.push(offer);
    localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(state.customOffers));
    render();
  });

  document.getElementById('btnExportCsv').addEventListener('click', () => {
    const ranked = getFilteredAndRankedOffers();
    const csv = exportToCsv(ranked);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nrt_kix_fares_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('csvImportInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const imported = parseCsvOffers(text);
    if (imported.length === 0) {
      alert('取り込めるデータが見つかりませんでした。origin (NRT/KIX), destination, airline, baseFare 列をご確認ください。');
      return;
    }
    state.customOffers = [...state.customOffers, ...imported];
    localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(state.customOffers));
    render();
    alert(`${imported.length}件のプランを取り込みました。`);
    e.target.value = '';
  });
}

initDefaultDates();
bindEvents();
fetchOffers();
