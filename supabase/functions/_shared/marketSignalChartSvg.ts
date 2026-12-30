/**
 * Pure 1200x675 (16:9) Barchart-inspired SVG chart renderer in Hey Air dark
 * palette (#0F0F12 canvas, #1A1A1F raised card, #FB3A5D brand accent,
 * #10B981 positive, #EF4444 negative).
 *
 * Rasterized to crisp PNG by `marketSignalPng.ts` using `@resvg/resvg-wasm`
 * with Hey's Inter TTF fonts.
 */
import {
  type CloseScorecardSignal,
  type DetectedSingleSignal,
  type FearGreedSignal,
  formatCompactUsd,
  formatIndexLevel,
  formatSignedPercent,
  formatSignedPoints,
  type MarketBellSignal,
  type WeeklyRecapSignal
} from "./marketSignals.ts";

const WIDTH = 1200;
const HEIGHT = 675;

const COLORS = {
  bg: "#0F0F12",
  border: "#2B2B33",
  brand: "#FB3A5D",
  brandSoft: "rgba(251, 58, 93, 0.16)",
  down: "#EF4444",
  downFill: "rgba(239, 68, 68, 0.18)",
  grid: "#23232B",
  inset: "#15151A",
  surface: "#1A1A1F",
  textPrimary: "#F4F4F6",
  textSecondary: "#A5A5B2",
  textTertiary: "#767684",
  up: "#10B981",
  upFill: "rgba(16, 185, 129, 0.18)"
} as const;

const escapeXml = (input: string): string =>
  input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const truncate = (value: string, max: number): string =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

/**
 * Renders a Barchart-style single-asset chart card (52W High/Low, Big Mover,
 * or Unusual Volume) at 1200x675.
 */
export const renderSingleSignalSvg = (signal: DetectedSingleSignal): string => {
  const { kicker, signalType, snapshot, volumeRatio } = signal;
  const {
    asset,
    changePercent,
    fiftyTwoWeekHigh,
    fiftyTwoWeekLow,
    price,
    series
  } = snapshot;

  const isUp = changePercent >= 0;
  const accent = isUp ? COLORS.up : COLORS.down;
  const accentFill = isUp ? COLORS.upFill : COLORS.downFill;

  // Use up to 1Y points for 52W signals, else last 45 trading days for sharper move readability
  const points =
    signalType === "52w_high" || signalType === "52w_low"
      ? series.slice(-252)
      : series.slice(-45);
  const windowLabel =
    signalType === "52w_high" || signalType === "52w_low"
      ? "1Y DAILY CLOSE"
      : "45D DAILY CLOSE";

  const chartX = 72;
  const chartY = 216;
  const chartW = 1056;
  const chartH = 292;

  const closes = points.map((p) => p.close);
  const rawMin = closes.length > 0 ? Math.min(...closes, price) : price * 0.95;
  const rawMax = closes.length > 0 ? Math.max(...closes, price) : price * 1.05;
  const span = Math.max(rawMax - rawMin, price * 0.02, 0.01);
  const minVal = rawMin - span * 0.1;
  const maxVal = rawMax + span * 0.1;

  const xFor = (idx: number, total: number): number =>
    total <= 1 ? chartX + chartW : chartX + (idx / (total - 1)) * chartW;
  const yFor = (val: number): number =>
    chartY + chartH - ((val - minVal) / (maxVal - minVal)) * chartH;

  const coords = points.map((p, i) => ({
    x: Number(xFor(i, points.length).toFixed(1)),
    y: Number(yFor(p.close).toFixed(1))
  }));

  const linePath =
    coords.length > 1
      ? coords.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x} ${pt.y}`).join(" ")
      : `M${chartX} ${chartY + chartH / 2} L${chartX + chartW} ${chartY + chartH / 2}`;

  const areaPath =
    coords.length > 1
      ? `${linePath} L${coords[coords.length - 1].x} ${chartY + chartH} L${coords[0].x} ${chartY + chartH} Z`
      : "";

  const lastPt =
    coords.length > 0
      ? coords[coords.length - 1]
      : { x: chartX + chartW, y: chartY + chartH / 2 };

  // 4 horizontal gridlines with right-aligned price labels inside chart frame
  const gridSteps = [0, 0.33, 0.67, 1];
  const gridLinesSvg = gridSteps
    .map((ratio) => {
      const y = Number((chartY + ratio * chartH).toFixed(1));
      const val = maxVal - ratio * (maxVal - minVal);
      const labelY = ratio === 0 ? y + 18 : y - 8;
      const lineSvg =
        ratio > 0 && ratio < 1
          ? `<line x1="${chartX}" y1="${y}" x2="${chartX + chartW}" y2="${y}" stroke="${COLORS.grid}" stroke-width="1" />`
          : "";
      return [
        lineSvg,
        `<text x="${chartX + chartW - 10}" y="${labelY}" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="13" font-weight="400">${escapeXml(formatIndexLevel(val, asset))}</text>`
      ].join("");
    })
    .join("");

  // Optional 52W High/Low reference dashed line
  let refLineSvg = "";
  const refValue =
    signalType === "52w_high"
      ? fiftyTwoWeekHigh
      : signalType === "52w_low"
        ? fiftyTwoWeekLow
        : null;
  if (refValue !== null && refValue >= minVal && refValue <= maxVal) {
    const ry = Number(yFor(refValue).toFixed(1));
    const refLabel =
      signalType === "52w_high"
        ? `52W HIGH ${formatIndexLevel(refValue, asset)}`
        : `52W LOW ${formatIndexLevel(refValue, asset)}`;
    const pillW = Math.max(124, Math.min(220, refLabel.length * 8 + 24));
    const pillY =
      ry - 28 >= chartY + 8 ? ry - 26 : Math.min(chartY + chartH - 30, ry + 8);
    refLineSvg = [
      `<line x1="${chartX}" y1="${ry}" x2="${chartX + chartW}" y2="${ry}" stroke="${accent}" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.7" />`,
      `<rect x="${chartX + 10}" y="${pillY}" width="${pillW}" height="22" rx="6" fill="${COLORS.bg}" stroke="${accent}" stroke-opacity="0.5" />`,
      `<text x="${chartX + 20}" y="${pillY + 15}" fill="${accent}" font-family="Inter" font-size="12" font-weight="600">${escapeXml(refLabel)}</text>`
    ].join("");
  }

  // Bottom stat pills (3 tiles)
  const stat1Label = "52W HIGH";
  const stat1Value =
    fiftyTwoWeekHigh !== null ? formatIndexLevel(fiftyTwoWeekHigh, asset) : "—";
  const stat2Label = "52W LOW";
  const stat2Value =
    fiftyTwoWeekLow !== null ? formatIndexLevel(fiftyTwoWeekLow, asset) : "—";
  const hasLiquidity =
    asset.kind === "stock" &&
    typeof asset.liquidityUsd === "number" &&
    Number.isFinite(asset.liquidityUsd) &&
    asset.liquidityUsd > 0;
  const stat3Label = hasLiquidity ? "BASE LIQUIDITY" : "VOL VS 20D AVG";
  const stat3Value = hasLiquidity
    ? formatCompactUsd(asset.liquidityUsd as number)
    : volumeRatio !== null
      ? `${volumeRatio.toFixed(1)}x`
      : "—";

  const footerUrl =
    asset.kind === "stock" && asset.stockSlug
      ? `hey.xyz/stock/${asset.stockSlug}`
      : "hey.xyz";
  const dateStamp = (
    Number.isFinite(snapshot.marketTime) && snapshot.marketTime > 0
      ? new Date(snapshot.marketTime * 1000)
      : new Date()
  )
    .toISOString()
    .slice(0, 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="88%" cy="10%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${COLORS.bg}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.34" />
      <stop offset="100%" stop-color="${accent}" stop-opacity="0.0" />
    </linearGradient>
  </defs>

  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.bg}" />
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)" />

  <!-- Outer card frame -->
  <rect x="36" y="32" width="1128" height="611" rx="24" fill="${COLORS.surface}" stroke="${COLORS.border}" stroke-width="1.5" />

  <!-- Kicker pill -->
  <rect x="72" y="64" width="${Math.max(156, Math.min(280, 52 + kicker.length * 10))}" height="32" rx="16" fill="${COLORS.brandSoft}" />
  <circle cx="92" cy="80" r="5" fill="${COLORS.brand}" />
  <text x="108" y="85" fill="${COLORS.textPrimary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="1.2">${escapeXml(kicker)}</text>

  <!-- Window badge right -->
  <text x="1128" y="85" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="1">${escapeXml(windowLabel)} · ${escapeXml(dateStamp)}</text>

  <!-- Asset title left -->
  <text x="72" y="148" fill="${COLORS.textPrimary}" font-family="Inter" font-size="46" font-weight="600">${escapeXml(asset.cashtag)}</text>
  <text x="72" y="180" fill="${COLORS.textSecondary}" font-family="Inter" font-size="20" font-weight="400">${escapeXml(truncate(asset.name, 42))}${asset.kind === "stock" ? " · Tokenized Stock on Base" : " · Global Macro"}</text>

  <!-- Live price & delta right -->
  <text x="1128" y="146" text-anchor="end" fill="${COLORS.textPrimary}" font-family="Inter" font-size="44" font-weight="600">${escapeXml(formatIndexLevel(price, asset))}</text>
  <rect x="978" y="160" width="150" height="34" rx="10" fill="${accentFill}" />
  <text x="1053" y="183" text-anchor="middle" fill="${accent}" font-family="Inter" font-size="19" font-weight="600">${escapeXml(formatSignedPercent(changePercent))}</text>

  <!-- Chart container -->
  <rect x="${chartX}" y="${chartY}" width="${chartW}" height="${chartH}" rx="14" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />
  ${gridLinesSvg}
  ${refLineSvg}
  ${areaPath ? `<path d="${areaPath}" fill="url(#areaGrad)" />` : ""}
  <path d="${linePath}" fill="none" stroke="${accent}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" />
  <circle cx="${lastPt.x}" cy="${lastPt.y}" r="6" fill="${accent}" stroke="${COLORS.bg}" stroke-width="3" />

  <!-- Bottom 3 metric wells -->
  <rect x="72" y="528" width="240" height="62" rx="12" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />
  <text x="90" y="550" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600" letter-spacing="0.8">${stat1Label}</text>
  <text x="90" y="576" fill="${COLORS.textPrimary}" font-family="Inter" font-size="21" font-weight="600">${escapeXml(stat1Value)}</text>

  <rect x="330" y="528" width="240" height="62" rx="12" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />
  <text x="348" y="550" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600" letter-spacing="0.8">${stat2Label}</text>
  <text x="348" y="576" fill="${COLORS.textPrimary}" font-family="Inter" font-size="21" font-weight="600">${escapeXml(stat2Value)}</text>

  <rect x="588" y="528" width="240" height="62" rx="12" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />
  <text x="606" y="550" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600" letter-spacing="0.8">${stat3Label}</text>
  <text x="606" y="576" fill="${COLORS.textPrimary}" font-family="Inter" font-size="21" font-weight="600">${escapeXml(stat3Value)}</text>

  <!-- Brand footer right -->
  <circle cx="910" cy="560" r="6" fill="${COLORS.brand}" />
  <text x="926" y="566" fill="${COLORS.textPrimary}" font-family="Inter" font-size="18" font-weight="600">${escapeXml(footerUrl)}</text>
</svg>`;
};

/**
 * Renders the daily US Market Close two-column horizontal bar scorecard
 * (Top 5 Gainers vs Top 5 Losers + S&P 500 / Gold / BTC macro footer).
 */
export const renderCloseScorecardSvg = (
  scorecard: CloseScorecardSignal
): string => {
  const { gainers, kicker, losers, macro, trackedStockCount } = scorecard;

  const maxAbs = Math.max(
    1,
    ...gainers.map((g) => Math.abs(g.changePercent)),
    ...losers.map((l) => Math.abs(l.changePercent))
  );

  const renderColumn = (
    items: CloseScorecardSignal["gainers"],
    originX: number,
    isGain: boolean
  ): string => {
    const color = isGain ? COLORS.up : COLORS.down;
    const fill = isGain ? COLORS.upFill : COLORS.downFill;
    const title = isGain ? "TOP GAINERS" : "TOP LOSERS";
    const colW = 514;
    const header = `<text x="${originX}" y="176" fill="${color}" font-family="Inter" font-size="14" font-weight="600" letter-spacing="1.2">${title}</text>`;

    const rows = items.slice(0, 5).map((item, idx) => {
      const y = 194 + idx * 62;
      const barMaxW = 190;
      const barW = Math.max(
        10,
        Math.round((Math.abs(item.changePercent) / maxAbs) * barMaxW)
      );
      return [
        `<rect x="${originX}" y="${y}" width="${colW}" height="52" rx="12" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />`,
        `<text x="${originX + 18}" y="${y + 32}" fill="${COLORS.textPrimary}" font-family="Inter" font-size="19" font-weight="600">${escapeXml(item.asset.cashtag)}</text>`,
        `<text x="${originX + 122}" y="${y + 32}" fill="${COLORS.textSecondary}" font-family="Inter" font-size="15" font-weight="400">${escapeXml(formatIndexLevel(item.price, item.asset))}</text>`,
        `<rect x="${originX + 216}" y="${y + 18}" width="${barMaxW}" height="16" rx="8" fill="${COLORS.grid}" />`,
        `<rect x="${originX + 216}" y="${y + 18}" width="${barW}" height="16" rx="8" fill="${color}" />`,
        `<rect x="${originX + 418}" y="${y + 11}" width="84" height="30" rx="8" fill="${fill}" />`,
        `<text x="${originX + 460}" y="${y + 32}" text-anchor="middle" fill="${color}" font-family="Inter" font-size="15" font-weight="600">${escapeXml(formatSignedPercent(item.changePercent))}</text>`
      ].join("");
    });

    return `${header}${rows.join("")}`;
  };

  const macroPills = macro
    .slice(0, 3)
    .map((m, idx) => {
      const x = 72 + idx * 276;
      const color = m.changePercent >= 0 ? COLORS.up : COLORS.down;
      return [
        `<rect x="${x}" y="528" width="260" height="62" rx="12" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />`,
        `<text x="${x + 16}" y="550" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600" letter-spacing="0.8">${escapeXml(m.asset.name.toUpperCase())}</text>`,
        `<text x="${x + 16}" y="576" fill="${COLORS.textPrimary}" font-family="Inter" font-size="19" font-weight="600">${escapeXml(formatIndexLevel(m.price, m.asset))}</text>`,
        `<text x="${x + 244}" y="576" text-anchor="end" fill="${color}" font-family="Inter" font-size="17" font-weight="600">${escapeXml(formatSignedPercent(m.changePercent))}</text>`
      ].join("");
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="90%" cy="8%" r="55%">
      <stop offset="0%" stop-color="${COLORS.brand}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${COLORS.bg}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.bg}" />
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)" />

  <rect x="36" y="32" width="1128" height="611" rx="24" fill="${COLORS.surface}" stroke="${COLORS.border}" stroke-width="1.5" />

  <!-- Header -->
  <rect x="72" y="60" width="290" height="32" rx="16" fill="${COLORS.brandSoft}" />
  <circle cx="92" cy="76" r="5" fill="${COLORS.brand}" />
  <text x="108" y="81" fill="${COLORS.textPrimary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="1.2">${escapeXml(kicker)}</text>
  <text x="1128" y="81" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="0.8">${trackedStockCount} TRADABLE BASE STOCKS</text>

  <text x="72" y="134" fill="${COLORS.textPrimary}" font-family="Inter" font-size="34" font-weight="600">Base Tokenized Stock Movers</text>

  ${renderColumn(gainers, 72, true)}
  ${renderColumn(losers, 614, false)}

  <!-- Macro strip + brand footer -->
  ${macroPills}
  <circle cx="950" cy="560" r="6" fill="${COLORS.brand}" />
  <text x="966" y="566" fill="${COLORS.textPrimary}" font-family="Inter" font-size="18" font-weight="600">hey.xyz/stock</text>
</svg>`;
};

/**
 * Renders the daily U.S. Stock Market Opening Bell (9:30 AM ET) / Closing Bell
 * (4:00 PM ET) card at 1200x675 with Dow Jones, S&P 500, and Nasdaq sparkline
 * tiles plus the 23/5 trading-day session strip.
 */
export const renderMarketBellSvg = (bell: MarketBellSignal): string => {
  const { dateEt, indices, isFriday, kicker, session } = bell;
  const isOpen = session === "open";
  const upCount = indices.filter((item) => item.changePercent >= 0).length;
  const toneLabel =
    upCount === indices.length
      ? "BROAD RALLY"
      : upCount === 0
        ? "BROAD SELLOFF"
        : "MIXED SESSION";
  const toneColor =
    upCount === indices.length
      ? COLORS.up
      : upCount === 0
        ? COLORS.down
        : COLORS.textSecondary;
  const toneFill =
    upCount === indices.length
      ? COLORS.upFill
      : upCount === 0
        ? COLORS.downFill
        : COLORS.inset;
  const glowColor =
    upCount === indices.length
      ? COLORS.up
      : upCount === 0
        ? COLORS.down
        : COLORS.brand;

  const titleText = isOpen
    ? "U.S. Stock Markets Opened"
    : "U.S. Stock Markets Closed";

  const cardDefs: string[] = [];
  const indexCardsSvg = indices
    .slice(0, 3)
    .map((snap, idx) => {
      const cx = 72 + idx * 360;
      const cy = 176;
      const cw = 336;
      const ch = 328;
      const isUp = snap.changePercent >= 0;
      const accent = isUp ? COLORS.up : COLORS.down;
      const accentFill = isUp ? COLORS.upFill : COLORS.downFill;
      const pointDelta = snap.price - snap.previousClose;
      const gradId = `bellArea${idx}`;

      cardDefs.push(
        `<linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${accent}" stop-opacity="0.30" /><stop offset="100%" stop-color="${accent}" stop-opacity="0.0" /></linearGradient>`
      );

      // 30-session mini sparkline
      const pts = snap.series.slice(-30);
      const sx = cx + 22;
      const sy = cy + 152;
      const sw = 292;
      const sh = 122;
      const closes = pts.map((p) => p.close);
      const rawMin =
        closes.length > 0
          ? Math.min(...closes, snap.price, snap.previousClose)
          : snap.price * 0.98;
      const rawMax =
        closes.length > 0
          ? Math.max(...closes, snap.price, snap.previousClose)
          : snap.price * 1.02;
      const span = Math.max(rawMax - rawMin, snap.price * 0.005, 0.01);
      const minVal = rawMin - span * 0.12;
      const maxVal = rawMax + span * 0.12;
      const xFor = (i: number, n: number) =>
        n <= 1 ? sx + sw : sx + (i / (n - 1)) * sw;
      const yFor = (v: number) =>
        sy + sh - ((v - minVal) / (maxVal - minVal)) * sh;

      const coords = pts.map((p, i) => ({
        x: Number(xFor(i, pts.length).toFixed(1)),
        y: Number(yFor(p.close).toFixed(1))
      }));
      const linePath =
        coords.length > 1
          ? coords
              .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x} ${pt.y}`)
              .join(" ")
          : `M${sx} ${sy + sh / 2} L${sx + sw} ${sy + sh / 2}`;
      const areaPath =
        coords.length > 1
          ? `${linePath} L${coords[coords.length - 1].x} ${sy + sh} L${coords[0].x} ${sy + sh} Z`
          : "";
      const lastPt =
        coords.length > 0
          ? coords[coords.length - 1]
          : { x: sx + sw, y: sy + sh / 2 };
      const prevY = Number(
        Math.max(
          sy + 4,
          Math.min(sy + sh - 4, yFor(snap.previousClose))
        ).toFixed(1)
      );

      return [
        `<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="16" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />`,
        `<text x="${cx + 22}" y="${cy + 34}" fill="${COLORS.textSecondary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="1.1">${escapeXml(snap.asset.name.toUpperCase())}</text>`,
        `<text x="${cx + cw - 22}" y="${cy + 34}" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="13" font-weight="600">${escapeXml(snap.asset.cashtag)}</text>`,
        `<text x="${cx + 22}" y="${cy + 84}" fill="${COLORS.textPrimary}" font-family="Inter" font-size="34" font-weight="600">${escapeXml(formatIndexLevel(snap.price, snap.asset))}</text>`,
        `<rect x="${cx + 22}" y="${cy + 100}" width="114" height="32" rx="9" fill="${accentFill}" />`,
        `<text x="${cx + 79}" y="${cy + 122}" text-anchor="middle" fill="${accent}" font-family="Inter" font-size="16" font-weight="600">${escapeXml(formatSignedPercent(snap.changePercent))}</text>`,
        `<text x="${cx + 148}" y="${cy + 121}" fill="${COLORS.textSecondary}" font-family="Inter" font-size="14" font-weight="400">${escapeXml(formatSignedPoints(pointDelta))} pts</text>`,
        `<line x1="${sx}" y1="${prevY}" x2="${sx + sw}" y2="${prevY}" stroke="${COLORS.grid}" stroke-width="1" stroke-dasharray="4 4" />`,
        areaPath ? `<path d="${areaPath}" fill="url(#${gradId})" />` : "",
        `<path d="${linePath}" fill="none" stroke="${accent}" stroke-width="2.75" stroke-linejoin="round" stroke-linecap="round" />`,
        `<circle cx="${lastPt.x}" cy="${lastPt.y}" r="4.5" fill="${accent}" stroke="${COLORS.inset}" stroke-width="2.5" />`,
        `<text x="${cx + 22}" y="${cy + 306}" fill="${COLORS.textTertiary}" font-family="Inter" font-size="11" font-weight="600" letter-spacing="0.8">30D TREND</text>`,
        `<text x="${cx + cw - 22}" y="${cy + 306}" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="11" font-weight="600">PREV ${escapeXml(formatIndexLevel(snap.previousClose, snap.asset))}</text>`
      ].join("");
    })
    .join("");

  const phases = [
    { active: false, label: "OVERNIGHT 9P–4A", w: 162 },
    { active: false, label: "PRE 4A–9:30A", w: 146 },
    { active: isOpen, label: "CORE 9:30A–4P", w: 166 },
    { active: !isOpen, label: "AFTER 4P–8P", w: 152 },
    { active: false, label: "PAUSE 8–9P", w: 130 }
  ];
  let phaseCursor = 90;
  const phasePillsSvg = phases
    .map((phase) => {
      const px = phaseCursor;
      phaseCursor += phase.w + 10;
      const fill = phase.active ? COLORS.upFill : COLORS.surface;
      const stroke = phase.active ? COLORS.up : COLORS.border;
      const textFill = phase.active ? COLORS.up : COLORS.textTertiary;
      return [
        `<rect x="${px}" y="562" width="${phase.w}" height="30" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1" />`,
        `<text x="${px + phase.w / 2}" y="581" text-anchor="middle" fill="${textFill}" font-family="Inter" font-size="11" font-weight="600" letter-spacing="0.5">${escapeXml(phase.label)}</text>`
      ].join("");
    })
    .join("");

  const scheduleRightNote = isOpen
    ? "CORE LIVE · EXTENDED UNTIL 8:00 PM ET"
    : isFriday
      ? "AFTER-HOURS UNTIL 8:00 PM ET WEEKLY CLOSE"
      : "AFTER-HOURS LIVE · OVERNIGHT RESUMES 9:00 PM ET";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="88%" cy="10%" r="55%">
      <stop offset="0%" stop-color="${glowColor}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${COLORS.bg}" stop-opacity="0" />
    </radialGradient>
    ${cardDefs.join("")}
  </defs>

  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.bg}" />
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)" />

  <!-- Outer card frame -->
  <rect x="36" y="32" width="1128" height="611" rx="24" fill="${COLORS.surface}" stroke="${COLORS.border}" stroke-width="1.5" />

  <!-- Top kicker + date -->
  <rect x="72" y="60" width="276" height="32" rx="16" fill="${COLORS.brandSoft}" />
  <circle cx="92" cy="76" r="5" fill="${COLORS.brand}" />
  <text x="108" y="81" fill="${COLORS.textPrimary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="1.2">${escapeXml(kicker)}</text>
  <text x="1128" y="81" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="0.8">${escapeXml(dateEt)} · 23/5 MARKET</text>

  <!-- Main title + breadth pill -->
  <text x="72" y="142" fill="${COLORS.textPrimary}" font-family="Inter" font-size="38" font-weight="600">${escapeXml(titleText)}</text>
  <rect x="942" y="112" width="186" height="34" rx="10" fill="${toneFill}" stroke="${COLORS.border}" stroke-width="1" />
  <text x="1035" y="134" text-anchor="middle" fill="${toneColor}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="1">${toneLabel}</text>

  <!-- 3 benchmark index cards -->
  ${indexCardsSvg}

  <!-- Bottom 23/5 trading-day strip -->
  <rect x="72" y="528" width="844" height="78" rx="14" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />
  <text x="90" y="550" fill="${COLORS.textSecondary}" font-family="Inter" font-size="11" font-weight="600" letter-spacing="0.9">23/5 U.S. TRADING DAY (ET)</text>
  <text x="898" y="550" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="11" font-weight="600" letter-spacing="0.6">${escapeXml(scheduleRightNote)}</text>
  ${phasePillsSvg}

  <!-- Brand footer tile -->
  <rect x="936" y="528" width="192" height="78" rx="14" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />
  <text x="956" y="552" fill="${COLORS.textTertiary}" font-family="Inter" font-size="11" font-weight="600" letter-spacing="0.9">24/7 ON BASE</text>
  <circle cx="962" cy="580" r="5.5" fill="${COLORS.brand}" />
  <text x="976" y="586" fill="${COLORS.textPrimary}" font-family="Inter" font-size="17" font-weight="600">hey.xyz/stock</text>
</svg>`;
};

/**
 * Renders the Sunday Weekly Crypto & Macro Recap card at 1200x675 with 5
 * horizontal performance rows (BTC, ETH, SOL, Gold, S&P 500).
 */
export const renderWeeklyRecapSvg = (recap: WeeklyRecapSignal): string => {
  const { dateStamp, kicker, rows } = recap;
  const maxAbs = Math.max(
    1,
    ...rows.map((r) => Math.abs(r.weeklyChangePercent))
  );
  const upCount = rows.filter((r) => r.weeklyChangePercent >= 0).length;
  const glowColor =
    upCount >= 4 ? COLORS.up : upCount <= 1 ? COLORS.down : COLORS.brand;

  const rowsSvg = rows
    .slice(0, 5)
    .map((row, idx) => {
      const y = 176 + idx * 72;
      const isUp = row.weeklyChangePercent >= 0;
      const color = isUp ? COLORS.up : COLORS.down;
      const fill = isUp ? COLORS.upFill : COLORS.downFill;
      const barMaxW = 340;
      const barW = Math.max(
        14,
        Math.round((Math.abs(row.weeklyChangePercent) / maxAbs) * barMaxW)
      );

      return [
        `<rect x="72" y="${y}" width="1056" height="58" rx="14" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />`,
        `<text x="96" y="${y + 36}" fill="${COLORS.textPrimary}" font-family="Inter" font-size="22" font-weight="600">${escapeXml(row.asset.name)}</text>`,
        `<text x="248" y="${y + 36}" fill="${COLORS.textTertiary}" font-family="Inter" font-size="16" font-weight="600">${escapeXml(row.asset.cashtag)}</text>`,
        `<text x="480" y="${y + 36}" text-anchor="end" fill="${COLORS.textPrimary}" font-family="Inter" font-size="21" font-weight="600">${escapeXml(formatIndexLevel(row.price, row.asset))}</text>`,
        `<rect x="520" y="${y + 21}" width="${barMaxW}" height="16" rx="8" fill="${COLORS.grid}" />`,
        `<rect x="520" y="${y + 21}" width="${barW}" height="16" rx="8" fill="${color}" />`,
        `<rect x="984" y="${y + 12}" width="124" height="34" rx="10" fill="${fill}" />`,
        `<text x="1046" y="${y + 35}" text-anchor="middle" fill="${color}" font-family="Inter" font-size="17" font-weight="600">${escapeXml(formatSignedPercent(row.weeklyChangePercent))}</text>`
      ].join("");
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="88%" cy="10%" r="55%">
      <stop offset="0%" stop-color="${glowColor}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${COLORS.bg}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.bg}" />
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)" />
  <rect x="36" y="32" width="1128" height="611" rx="24" fill="${COLORS.surface}" stroke="${COLORS.border}" stroke-width="1.5" />

  <rect x="72" y="60" width="290" height="32" rx="16" fill="${COLORS.brandSoft}" />
  <circle cx="92" cy="76" r="5" fill="${COLORS.brand}" />
  <text x="108" y="81" fill="${COLORS.textPrimary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="1.2">${escapeXml(kicker)}</text>
  <text x="1128" y="81" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="0.8">7-DAY PERFORMANCE · ${escapeXml(dateStamp)}</text>

  <text x="72" y="142" fill="${COLORS.textPrimary}" font-family="Inter" font-size="38" font-weight="600">Weekly Crypto &amp; Macro Recap</text>

  ${rowsSvg}

  <text x="72" y="588" fill="${COLORS.textSecondary}" font-family="Inter" font-size="15" font-weight="400">Weekly Crypto &amp; Macro Snapshot · @heynews</text>
  <circle cx="1032" cy="582" r="6" fill="${COLORS.brand}" />
  <text x="1048" y="588" fill="${COLORS.textPrimary}" font-family="Inter" font-size="18" font-weight="600">hey.xyz</text>
</svg>`;
};

/**
 * Renders the Crypto Fear & Greed Index extreme-sentiment card at 1200x675
 * with a 0–100 spectrum bar, 7-day trend dots, and BTC/ETH live context.
 */
export const renderFearGreedSvg = (signal: FearGreedSignal): string => {
  const {
    btcSnapshot,
    classification,
    dateStamp,
    ethSnapshot,
    history,
    kicker,
    value
  } = signal;
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const isFear = clamped <= 45;
  const accent = isFear ? COLORS.down : COLORS.up;
  const accentFill = isFear ? COLORS.downFill : COLORS.upFill;

  const barX = 72;
  const barY = 300;
  const barW = 1056;
  const barH = 26;
  const markerX = Number((barX + (clamped / 100) * barW).toFixed(1));

  // 7-day history chips
  const historyTiles = history
    .slice(-7)
    .map((pt, idx, arr) => {
      const tileW = 136;
      const gap = 17;
      const tx = 72 + idx * (tileW + gap);
      const isLast = idx === arr.length - 1;
      const ptColor =
        pt.value <= 25
          ? COLORS.down
          : pt.value >= 75
            ? COLORS.up
            : COLORS.textSecondary;
      const dayLabel = new Date(pt.timestamp * 1000).toISOString().slice(5, 10);
      return [
        `<rect x="${tx}" y="388" width="${tileW}" height="96" rx="12" fill="${COLORS.inset}" stroke="${isLast ? accent : COLORS.border}" stroke-width="${isLast ? 1.5 : 1}" />`,
        `<text x="${tx + tileW / 2}" y="416" text-anchor="middle" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600">${escapeXml(dayLabel)}</text>`,
        `<text x="${tx + tileW / 2}" y="458" text-anchor="middle" fill="${ptColor}" font-family="Inter" font-size="30" font-weight="600">${pt.value}</text>`
      ].join("");
    })
    .join("");

  const contextTiles: string[] = [];
  if (btcSnapshot) {
    const c = btcSnapshot.changePercent >= 0 ? COLORS.up : COLORS.down;
    contextTiles.push(
      `<rect x="72" y="528" width="380" height="62" rx="12" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />` +
        `<text x="92" y="550" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600" letter-spacing="0.8">BITCOIN ($BTC)</text>` +
        `<text x="92" y="576" fill="${COLORS.textPrimary}" font-family="Inter" font-size="20" font-weight="600">${escapeXml(formatIndexLevel(btcSnapshot.price, btcSnapshot.asset))}</text>` +
        `<text x="432" y="576" text-anchor="end" fill="${c}" font-family="Inter" font-size="18" font-weight="600">${escapeXml(formatSignedPercent(btcSnapshot.changePercent))}</text>`
    );
  }
  if (ethSnapshot) {
    const c = ethSnapshot.changePercent >= 0 ? COLORS.up : COLORS.down;
    contextTiles.push(
      `<rect x="472" y="528" width="380" height="62" rx="12" fill="${COLORS.inset}" stroke="${COLORS.border}" stroke-width="1" />` +
        `<text x="492" y="550" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600" letter-spacing="0.8">ETHEREUM ($ETH)</text>` +
        `<text x="492" y="576" fill="${COLORS.textPrimary}" font-family="Inter" font-size="20" font-weight="600">${escapeXml(formatIndexLevel(ethSnapshot.price, ethSnapshot.asset))}</text>` +
        `<text x="832" y="576" text-anchor="end" fill="${c}" font-family="Inter" font-size="18" font-weight="600">${escapeXml(formatSignedPercent(ethSnapshot.changePercent))}</text>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="88%" cy="10%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.24" />
      <stop offset="100%" stop-color="${COLORS.bg}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="fngGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#EF4444" />
      <stop offset="30%" stop-color="#F59E0B" />
      <stop offset="50%" stop-color="#A5A5B2" />
      <stop offset="75%" stop-color="#34D399" />
      <stop offset="100%" stop-color="#10B981" />
    </linearGradient>
  </defs>

  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.bg}" />
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)" />
  <rect x="36" y="32" width="1128" height="611" rx="24" fill="${COLORS.surface}" stroke="${COLORS.border}" stroke-width="1.5" />

  <rect x="72" y="60" width="330" height="32" rx="16" fill="${accentFill}" />
  <circle cx="92" cy="76" r="5" fill="${accent}" />
  <text x="108" y="81" fill="${accent}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="1.2">${escapeXml(kicker)}</text>
  <text x="1128" y="81" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="13" font-weight="600" letter-spacing="0.8">CRYPTO SENTIMENT · ${escapeXml(dateStamp)}</text>

  <text x="72" y="152" fill="${COLORS.textPrimary}" font-family="Inter" font-size="40" font-weight="600">Crypto Fear &amp; Greed Index</text>
  <text x="72" y="190" fill="${COLORS.textSecondary}" font-family="Inter" font-size="20" font-weight="400">7-day sentiment trajectory &amp; live market regime</text>

  <!-- Big score right -->
  <text x="1128" y="168" text-anchor="end" fill="${accent}" font-family="Inter" font-size="68" font-weight="600">${clamped}</text>
  <text x="1128" y="200" text-anchor="end" fill="${COLORS.textSecondary}" font-family="Inter" font-size="16" font-weight="600" letter-spacing="1">${escapeXml(classification.toUpperCase())} / 100</text>

  <!-- Spectrum gauge -->
  <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="13" fill="url(#fngGrad)" />
  <circle cx="${markerX}" cy="${barY + barH / 2}" r="18" fill="${COLORS.bg}" stroke="${accent}" stroke-width="5" />
  <text x="${barX}" y="352" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600">0 · EXTREME FEAR</text>
  <text x="${barX + barW / 2}" y="352" text-anchor="middle" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600">50 · NEUTRAL</text>
  <text x="${barX + barW}" y="352" text-anchor="end" fill="${COLORS.textTertiary}" font-family="Inter" font-size="12" font-weight="600">100 · EXTREME GREED</text>

  <!-- 7-day trend tiles -->
  ${historyTiles}

  <!-- BTC / ETH + Brand footer -->
  ${contextTiles.join("")}
  <circle cx="1032" cy="560" r="6" fill="${COLORS.brand}" />
  <text x="1048" y="566" fill="${COLORS.textPrimary}" font-family="Inter" font-size="18" font-weight="600">hey.xyz</text>
</svg>`;
};
