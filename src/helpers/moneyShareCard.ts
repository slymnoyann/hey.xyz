/**
 * Money that went from one thing to another, as a picture to share: a transfer
 * between two networks, or a stock bought and sold. Two marks and the light that
 * went from one to the other. Dark on purpose, so it stands out in a feed of
 * either theme.
 *
 * Loaded only from a share dialog, never with a page.
 */

import {
  canvasToPng,
  fitFont,
  fontFamily,
  fontsReady,
  loadImage,
  withAlpha
} from "@/helpers/shareCardCanvas";

const WIDTH = 1200;
/** 16:9, shown uncropped in a feed. A link's picture is a little flatter. */
const HEIGHT = 675;
const MARGIN = 64;
const MARK = 92;
const BADGE = 32;
const FROM_X = 250;
const TO_X = WIDTH - 250;
const LINE_Y = 338;

export interface ShareCardEnd {
  /** Already formatted, in English like all that Hey shares: "0.05 ETH". */
  amount: string;
  /** On the corner of the mark: the network it is on. */
  badge?: { logo: string | null; name: string };
  caption: string;
  color: string;
  logo: string | null;
  /** Its first letter stands in for a logo that did not come. */
  name: string;
}

const glow = (
  context: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  radius: number,
  strength: number
) =>
  withAlpha(context, strength, () => {
    const light = context.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, "transparent");
    context.fillStyle = light;
    context.fillRect(0, 0, WIDTH, HEIGHT);
  });

/** A round mark; the first letter stands in for a logo that did not come. */
const disc = (
  context: CanvasRenderingContext2D,
  {
    color,
    family,
    logo,
    name,
    radius,
    x,
    y
  }: {
    color: string;
    family: string;
    logo: HTMLImageElement | null;
    name: string;
    radius: number;
    x: number;
    y: number;
  }
) => {
  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.clip();
  context.fillStyle = logo ? "white" : color;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);

  if (logo) {
    context.drawImage(logo, x - radius, y - radius, radius * 2, radius * 2);
  } else {
    context.fillStyle = "white";
    context.font = `700 ${radius}px ${family}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(name.slice(0, 1).toUpperCase(), x, y + radius * 0.06);
  }

  context.restore();
};

const drawEnd = async (
  context: CanvasRenderingContext2D,
  { amount, badge, caption, color, logo, name }: ShareCardEnd,
  x: number,
  family: string
) => {
  const [mark, corner] = await Promise.all([
    logo ? loadImage(logo, true) : null,
    badge?.logo ? loadImage(badge.logo, true) : null
  ]);

  // Some hosts do not let a canvas read a coin's logo. Its network's says more
  // than a letter does.
  disc(context, {
    color,
    family,
    logo: mark ?? corner,
    name,
    radius: MARK,
    x,
    y: LINE_Y
  });
  // A dark logo on a dark card needs an edge.
  withAlpha(context, 0.22, () => {
    context.strokeStyle = "white";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, LINE_Y, MARK, 0, Math.PI * 2);
    context.stroke();
  });

  if (badge) {
    const badgeX = x + MARK * 0.74;
    const badgeY = LINE_Y + MARK * 0.74;
    context.fillStyle = "black";
    context.beginPath();
    context.arc(badgeX, badgeY, BADGE + 8, 0, Math.PI * 2);
    context.fill();
    disc(context, {
      color,
      family,
      logo: corner,
      name: badge.name,
      radius: BADGE,
      x: badgeX,
      y: badgeY
    });
  }

  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  const size = fitFont(context, amount, 800, 60, 440, family);
  context.fillStyle = "white";
  context.font = `800 ${size}px ${family}`;
  context.fillText(amount, x, 520);
  withAlpha(context, 0.66, () => {
    context.fillStyle = "white";
    context.font = `500 32px ${family}`;
    context.fillText(caption, x, 566, 400);
  });
};

export const renderMoneyShareCard = async ({
  from,
  headline,
  height = HEIGHT,
  link,
  note,
  to
}: {
  from: ShareCardEnd;
  /** Over the way: how long it took, or what was done. */
  headline: string | null;
  height?: number;
  /** Where it can be done: "hey.xyz/bridge". */
  link: string;
  /** In the other corner. */
  note: string;
  to: ShareCardEnd;
}): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("canvas");
  }

  const family = fontFamily();
  await fontsReady(family);
  const hey = await loadImage("/logo-nav.png");

  context.fillStyle = "black";
  context.fillRect(0, 0, WIDTH, height);
  // The header keeps its place; the rest stands in the middle of any height.
  const shift = (height - HEIGHT) / 2;
  glow(context, from.color, FROM_X, LINE_Y + shift, 420, 0.5);
  glow(context, to.color, TO_X, LINE_Y + shift, 420, 0.5);

  // Whose card it is.
  context.textBaseline = "middle";
  context.textAlign = "left";
  const hasLogo = Boolean(hey);

  if (hey) {
    context.drawImage(hey, MARGIN, 52, 52, 52);
  }

  context.fillStyle = "white";
  context.font = `700 36px ${family}`;
  context.fillText(link, MARGIN + (hasLogo ? 68 : 0), 80);
  context.textAlign = "right";
  withAlpha(context, 0.66, () => {
    context.fillStyle = "white";
    context.font = `500 30px ${family}`;
    context.fillText(note, WIDTH - MARGIN, 80);
  });

  context.translate(0, shift);

  // The way, brightest where the money has just come from.
  const start = FROM_X + MARK + 34;
  const end = TO_X - MARK - 34;
  const way = context.createLinearGradient(start, 0, end, 0);
  way.addColorStop(0, from.color);
  way.addColorStop(1, to.color);
  context.save();
  context.strokeStyle = way;
  context.lineCap = "round";
  context.lineWidth = 12;
  context.shadowBlur = 36;
  context.shadowColor = to.color;
  context.beginPath();
  context.moveTo(start, LINE_Y);
  context.lineTo(end, LINE_Y);
  context.stroke();
  context.restore();
  context.fillStyle = "white";
  context.beginPath();
  context.arc(end, LINE_Y, 13, 0, Math.PI * 2);
  context.fill();

  if (headline !== null) {
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.fillStyle = "white";
    const size = fitFont(context, headline, 800, 64, end - start, family);
    context.font = `800 ${size}px ${family}`;
    context.fillText(headline, WIDTH / 2, LINE_Y - 40);
  }

  await drawEnd(context, from, FROM_X, family);
  await drawEnd(context, to, TO_X, family);

  return canvasToPng(canvas);
};
