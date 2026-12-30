/**
 * "What if you had bought?" as a picture to share. Dark on purpose: the line is
 * the only light on it, so it stands out in a feed of either theme.
 *
 * Loaded only from the share dialog, never with the page.
 */

import {
  canvasToPng,
  fitFont,
  fontFamily,
  fontsReady,
  loadImage,
  roundRect,
  themeColor,
  withAlpha
} from "@/helpers/shareCardCanvas";
import type { StockPriceLine } from "@/helpers/stockPriceLine";

/** 16:9, shown uncropped in a feed. */
export const WHAT_IF_CARD_WIDTH = 1200;
export const WHAT_IF_CARD_HEIGHT = 675;

/** Already formatted, in English like every shared stock card. */
export interface WhatIfCardData {
  /** "5 years ago". */
  age: string;
  amount: string;
  /** The company's colour, or null for a black and white logo. */
  brandColor: string | null;
  /** "Dec 2021". */
  from: string;
  isUp: boolean;
  line: StockPriceLine;
  logoUrl: string;
  name: string;
  percent: string;
  symbol: string;
  value: string;
}

const LINE_STEPS = 260;
const MARGIN = 64;
const CHART_TOP = 384;
const CHART_BOTTOM = 588;
/** Room for the end of the line to glow. */
const CHART_RIGHT = WHAT_IF_CARD_WIDTH - 72;
/** Over this last stretch the light under the line fades away. */
const LIGHT_OUT = 220;

const glowAt = (
  context: CanvasRenderingContext2D,
  color: string,
  [x, y, radius]: readonly [number, number, number],
  strength: number
) =>
  withAlpha(context, strength, () => {
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, "transparent");
    context.fillStyle = glow;
    context.fillRect(0, 0, WHAT_IF_CARD_WIDTH, WHAT_IF_CARD_HEIGHT);
  });

const faint = (
  context: CanvasRenderingContext2D,
  strength: number,
  font: string,
  text: string,
  x: number,
  y: number
) =>
  withAlpha(context, strength, () => {
    context.fillStyle = "white";
    context.font = font;
    context.fillText(text, x, y);
  });

export const renderWhatIfShareCard = async (
  data: WhatIfCardData
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  canvas.width = WHAT_IF_CARD_WIDTH;
  canvas.height = WHAT_IF_CARD_HEIGHT;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("canvas");
  }

  const family = fontFamily();
  const trend = data.isUp
    ? themeColor("success-400", "mediumseagreen")
    : themeColor("danger-400", "lightcoral");
  await fontsReady(family);
  const [logo, hey] = await Promise.all([
    loadImage(data.logoUrl),
    loadImage("/logo-nav.png")
  ]);

  context.fillStyle = "black";
  context.fillRect(0, 0, WHAT_IF_CARD_WIDTH, WHAT_IF_CARD_HEIGHT);
  glowAt(context, data.brandColor ?? trend, [1040, 40, 720], 0.55);
  glowAt(context, trend, [CHART_RIGHT, CHART_TOP + 40, 420], 0.22);

  // The company, and whose card it is.
  context.textBaseline = "middle";
  context.save();
  roundRect(context, MARGIN, 56, 104, 104, 30);
  context.clip();
  context.fillStyle = "white";
  context.fillRect(MARGIN, 56, 104, 104);

  if (logo) {
    context.drawImage(logo, MARGIN, 56, 104, 104);
  } else {
    context.fillStyle = "black";
    context.font = `700 52px ${family}`;
    context.textAlign = "center";
    context.fillText(data.name.slice(0, 1), MARGIN + 52, 110);
  }

  context.restore();
  // A black logo needs an edge to be seen on black.
  withAlpha(context, 0.22, () => {
    context.strokeStyle = "white";
    context.lineWidth = 2;
    roundRect(context, MARGIN, 56, 104, 104, 30);
    context.stroke();
  });
  context.textAlign = "left";
  context.fillStyle = "white";
  context.font = `700 46px ${family}`;
  context.fillText(data.name, MARGIN + 132, 90, 560);
  faint(context, 0.62, `500 30px ${family}`, data.symbol, MARGIN + 132, 136);

  context.textAlign = "right";
  context.fillStyle = "white";
  context.font = `700 34px ${family}`;
  context.fillText("hey.xyz/stock", WHAT_IF_CARD_WIDTH - MARGIN, 108);
  const brandWidth = context.measureText("hey.xyz/stock").width;

  if (hey) {
    context.drawImage(
      hey,
      WHAT_IF_CARD_WIDTH - MARGIN - brandWidth - 60,
      84,
      46,
      46
    );
  }

  // What was put in, what it became.
  context.textAlign = "left";
  faint(
    context,
    0.74,
    `500 38px ${family}`,
    `${data.amount} put in ${data.age} is now`,
    MARGIN,
    214
  );
  const size = fitFont(context, data.value, 800, 146, 700, family);
  context.fillStyle = "white";
  context.font = `800 ${size}px ${family}`;
  context.fillText(data.value, MARGIN - 4, 322);
  const valueWidth = context.measureText(data.value).width;
  context.font = `700 44px ${family}`;
  const pillWidth = context.measureText(data.percent).width + 48;
  const pillX = MARGIN + valueWidth + 28;
  withAlpha(context, 0.2, () => {
    context.fillStyle = trend;
    roundRect(context, pillX, 288, pillWidth, 72, 36);
    context.fill();
  });
  context.fillStyle = trend;
  context.fillText(data.percent, pillX + 24, 326);

  // The line, from the left edge to a glowing today.
  const spots = Array.from({ length: LINE_STEPS + 1 }, (_, index) => {
    const spot = data.line.spotAt(index / LINE_STEPS);

    return {
      x: spot.x * CHART_RIGHT,
      y: CHART_TOP + spot.y * (CHART_BOTTOM - CHART_TOP)
    };
  });
  const trace = (target: CanvasRenderingContext2D) => {
    target.beginPath();

    for (const { x, y } of spots) {
      target.lineTo(x, y);
    }
  };
  const end = spots[LINE_STEPS];

  // The light under it, on a sheet of its own: it goes out on the way to today,
  // so it ends without an edge.
  const sheet = document.createElement("canvas");
  sheet.width = WHAT_IF_CARD_WIDTH;
  sheet.height = WHAT_IF_CARD_HEIGHT;
  const light = sheet.getContext("2d");

  if (light) {
    const down = light.createLinearGradient(0, CHART_TOP, 0, CHART_BOTTOM);
    down.addColorStop(0, trend);
    down.addColorStop(1, "transparent");
    trace(light);
    light.lineTo(end.x, CHART_BOTTOM + 8);
    light.lineTo(0, CHART_BOTTOM + 8);
    light.closePath();
    light.fillStyle = down;
    light.fill();
    const out = light.createLinearGradient(end.x - LIGHT_OUT, 0, end.x, 0);
    out.addColorStop(0, "black");
    out.addColorStop(1, "transparent");
    light.globalCompositeOperation = "destination-in";
    light.fillStyle = out;
    light.fillRect(0, 0, WHAT_IF_CARD_WIDTH, WHAT_IF_CARD_HEIGHT);
    withAlpha(context, 0.34, () => context.drawImage(sheet, 0, 0));
  }

  context.save();
  context.strokeStyle = trend;
  context.lineWidth = 7;
  context.lineJoin = "round";
  context.lineCap = "round";
  context.shadowBlur = 28;
  context.shadowColor = trend;
  trace(context);
  context.stroke();
  context.restore();
  withAlpha(context, 0.28, () => {
    context.fillStyle = trend;
    context.beginPath();
    context.arc(end.x, end.y, 26, 0, Math.PI * 2);
    context.fill();
  });
  context.fillStyle = "white";
  context.beginPath();
  context.arc(end.x, end.y, 11, 0, Math.PI * 2);
  context.fill();

  const footer = `500 26px ${family}`;
  faint(context, 0.6, footer, data.from, MARGIN, 632);
  context.textAlign = "right";
  faint(context, 0.6, footer, "Today", WHAT_IF_CARD_WIDTH - MARGIN, 632);
  context.textAlign = "center";
  faint(
    context,
    0.42,
    `500 22px ${family}`,
    "Past prices, dividends not included. No promise about the future.",
    WHAT_IF_CARD_WIDTH / 2,
    632
  );

  return canvasToPng(canvas);
};
