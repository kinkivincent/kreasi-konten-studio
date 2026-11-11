import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export type ThumbLayout = "kiri" | "tengah" | "kanan";

export type ThumbDesign = {
  headline: string;
  subtext: string;
  palette: [string, string, string];
  bgImage: string | null;
  layout: ThumbLayout;
  fontScale: number;
  darken: number;
};

export type ThumbnailCanvasHandle = { download: (filename: string) => void };

const W = 1280;
const H = 720;
const HEX = /^#[0-9a-f]{6}$/i;
export const safeHex = (c: string | undefined, fallback: string) =>
  c && HEX.test(c) ? c : fallback;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws a 1280×720 YouTube thumbnail on a canvas and exposes PNG download. */
export const ThumbnailCanvas = forwardRef<ThumbnailCanvasHandle, { design: ThumbDesign }>(
  function ThumbnailCanvas({ design }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useImperativeHandle(ref, () => ({
      download: (filename) => {
        const c = canvasRef.current;
        if (!c) return;
        const a = document.createElement("a");
        a.href = c.toDataURL("image/png");
        a.download = filename;
        a.click();
      },
    }));

    useEffect(() => {
      let cancelled = false;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const [c1, c2, c3] = design.palette;

      const draw = (img: HTMLImageElement | null) => {
        if (cancelled) return;
        ctx.clearRect(0, 0, W, H);
        if (img) {
          const scale = Math.max(W / img.width, H / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
        } else {
          const g = ctx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, c1);
          g.addColorStop(1, c2);
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        }
        // side-weighted shade for legibility
        const shade = ctx.createLinearGradient(
          design.layout === "kanan" ? W : 0,
          0,
          design.layout === "kanan" ? 0 : W,
          0,
        );
        const a = design.darken;
        shade.addColorStop(0, `rgba(0,0,0,${a})`);
        shade.addColorStop(
          design.layout === "tengah" ? 0.5 : 0.7,
          `rgba(0,0,0,${a * (design.layout === "tengah" ? 0.9 : 0.25)})`,
        );
        shade.addColorStop(1, `rgba(0,0,0,${design.layout === "tengah" ? a : 0})`);
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, W, H);

        const align: CanvasTextAlign =
          design.layout === "kiri" ? "left" : design.layout === "kanan" ? "right" : "center";
        const x = design.layout === "kiri" ? 70 : design.layout === "kanan" ? W - 70 : W / 2;
        const maxW = design.layout === "tengah" ? W - 160 : W * 0.6;
        const size = Math.round(150 * design.fontScale);
        ctx.font = `${size}px "Bebas Neue", Impact, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = "alphabetic";
        const lines = wrap(ctx, design.headline.toUpperCase(), maxW).slice(0, 3);
        const lineH = size * 0.92;
        const sub = design.subtext.trim();
        const blockH = lines.length * lineH + (sub ? 90 : 0);
        let y = (H - blockH) / 2 + size * 0.8;
        for (const line of lines) {
          ctx.lineJoin = "round";
          ctx.lineWidth = size * 0.12;
          ctx.strokeStyle = "rgba(0,0,0,0.85)";
          ctx.strokeText(line, x, y);
          ctx.fillStyle = c3;
          ctx.fillText(line, x, y);
          y += lineH;
        }
        if (sub) {
          ctx.font = `700 44px "Manrope", sans-serif`;
          const tw = ctx.measureText(sub.toUpperCase()).width;
          const padX = 22;
          const bx =
            align === "left" ? x : align === "right" ? x - tw - padX * 2 : x - tw / 2 - padX;
          const by = y - size * 0.55;
          ctx.fillStyle = c1;
          ctx.fillRect(bx, by, tw + padX * 2, 66);
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "left";
          ctx.fillText(sub.toUpperCase(), bx + padX, by + 48);
        }
      };

      void document.fonts?.ready.then(() => {
        if (design.bgImage) {
          const img = new Image();
          img.onload = () => draw(img);
          img.onerror = () => draw(null);
          img.src = design.bgImage;
        } else draw(null);
      });
      return () => {
        cancelled = true;
      };
    }, [design]);

    return (
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="aspect-video w-full rounded-xl border border-border bg-muted"
        aria-label="Pratinjau thumbnail"
      />
    );
  },
);
