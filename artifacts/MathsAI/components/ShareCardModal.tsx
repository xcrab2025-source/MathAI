import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import QRCode from "qrcode";

import type {
  BankProblem,
  FigureAnimation,
  FigureComputation,
  FigureRender,
} from "@/data/types";
import { useColors } from "@/hooks/useColors";
import {
  AiError,
  fetchBankAliasSuggestions,
  removeBankShortLinkAlias,
  setBankShortLinkAlias,
  type BankShortLinkInfo,
} from "@/lib/api";

type Pt = [number, number];

type Props = {
  visible: boolean;
  onClose: () => void;
  problem: BankProblem;
  shareUrl: string;
  shortInfo: BankShortLinkInfo | null;
  onShortInfoChange: (info: BankShortLinkInfo) => void;
};

const CARD_WIDTH = 720;
const CARD_HEIGHT = 420;

function stripLatex(input: string): string {
  return input
    .replace(/\$\$?([^$]+)\$\$?/g, "$1")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\(?:left|right)/g, "")
    .replace(/\\[a-zA-Z]+\s?/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let current = "";
  for (const ch of text) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth) {
      if (lines.length === maxLines - 1) {
        let truncated = current;
        while (
          truncated.length > 1 &&
          ctx.measureText(truncated + "…").width > maxWidth
        ) {
          truncated = truncated.slice(0, -1);
        }
        lines.push(truncated + "…");
        return lines;
      }
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function computePointPlain(
  spec: FigureComputation,
  resolved: Map<string, Pt>,
  t: number,
): Pt {
  const get = (n: string): Pt => {
    const v = resolved.get(n);
    if (!v) throw new Error(`unknown point: ${n}`);
    return v;
  };
  switch (spec.kind) {
    case "paramOnSegment": {
      const a = get(spec.from);
      const b = get(spec.to);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    case "rotate": {
      const src = get(spec.src);
      const c = get(spec.center);
      const rad = (spec.angleDeg * Math.PI) / 180;
      const dx = src[0] - c[0];
      const dy = src[1] - c[1];
      return [
        c[0] + dx * Math.cos(rad) - dy * Math.sin(rad),
        c[1] + dx * Math.sin(rad) + dy * Math.cos(rad),
      ];
    }
    case "intersect": {
      const a = get(spec.line1[0]);
      const b = get(spec.line1[1]);
      const c = get(spec.line2[0]);
      const d = get(spec.line2[1]);
      const denom =
        (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(denom) < 1e-9) {
        return [
          (a[0] + b[0] + c[0] + d[0]) / 4,
          (a[1] + b[1] + c[1] + d[1]) / 4,
        ];
      }
      const s =
        ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / denom;
      return [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])];
    }
    case "reflect": {
      const src = get(spec.src);
      const a = get(spec.over[0]);
      const b = get(spec.over[1]);
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len2 = dx * dx + dy * dy;
      if (len2 < 1e-9) return src;
      const u = ((src[0] - a[0]) * dx + (src[1] - a[1]) * dy) / len2;
      const fx = a[0] + u * dx;
      const fy = a[1] + u * dy;
      return [2 * fx - src[0], 2 * fy - src[1]];
    }
    default:
      return [0, 0];
  }
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function renderItemSvg(
  r: FigureRender,
  get: (n: string) => Pt,
  getRaw: (n: string) => Pt,
  project: (p: Pt) => Pt,
  highlight?: Set<string>,
): string {
  const stroke = "#1f2937";
  const accent = "#7c4dff";
  const hi = highlight ?? new Set<string>();
  const isPointHi = (n: string): boolean => hi.has(n);
  const isSegHi = (a: string, b: string): boolean =>
    hi.has(`${a}${b}`) || hi.has(`${b}${a}`) || (isPointHi(a) && isPointHi(b));
  const isPolyHi = (names: string[]): boolean =>
    names.length > 0 && names.every((n) => isPointHi(n));
  switch (r.kind) {
    case "polygon": {
      const pts = r.points
        .map(get)
        .map((p: Pt) => `${p[0]},${p[1]}`)
        .join(" ");
      const hit = isPolyHi(r.points);
      const sw = hit ? 2.6 : 1.4;
      const sc = hit ? accent : (r.stroke ?? stroke);
      return `<polygon points="${pts}" fill="${r.fill ?? "rgba(120,180,255,0.15)"}" stroke="${sc}" stroke-width="${sw}"${r.dashed ? ' stroke-dasharray="4 3"' : ""}/>`;
    }
    case "segment": {
      const a = get(r.from);
      const b = get(r.to);
      const hit = isSegHi(r.from, r.to);
      const sw = hit ? Math.max(2.6, (r.width ?? 1.4) + 1.2) : (r.width ?? 1.4);
      const sc = hit ? accent : (r.stroke ?? stroke);
      return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${sc}" stroke-width="${sw}"${r.dashed ? ' stroke-dasharray="4 3"' : ""}/>`;
    }
    case "point": {
      const p = get(r.at);
      const hit = isPointHi(r.at);
      const radius = hit ? Math.max(5, (r.r ?? 3.5) + 1.6) : (r.r ?? 3.5);
      const fill = hit ? accent : (r.color ?? accent);
      const ring = hit
        ? `<circle cx="${p[0]}" cy="${p[1]}" r="${radius + 2}" fill="none" stroke="${accent}" stroke-width="1.4" opacity="0.55"/>`
        : "";
      return `${ring}<circle cx="${p[0]}" cy="${p[1]}" r="${radius}" fill="${fill}"/>`;
    }
    case "label": {
      const p = get(r.at);
      return `<text x="${p[0] + (r.dx ?? 0)}" y="${p[1] + (r.dy ?? 0)}" font-size="11" fill="${r.color ?? stroke}">${escapeXml(r.text)}</text>`;
    }
    case "angleArc": {
      const center = get(r.at);
      const a = get(r.from);
      const b = get(r.to);
      const va = [a[0] - center[0], a[1] - center[1]] as const;
      const vb = [b[0] - center[0], b[1] - center[1]] as const;
      const la = Math.hypot(va[0], va[1]);
      const lb = Math.hypot(vb[0], vb[1]);
      if (la < 1e-6 || lb < 1e-6) return "";
      const radius = r.r ?? 14;
      const p1 = [
        center[0] + (va[0] / la) * radius,
        center[1] + (va[1] / la) * radius,
      ];
      const p2 = [
        center[0] + (vb[0] / lb) * radius,
        center[1] + (vb[1] / lb) * radius,
      ];
      const cross = va[0] * vb[1] - va[1] * vb[0];
      const sweep = cross > 0 ? 0 : 1;
      const d = `M ${p1[0]} ${p1[1]} A ${radius} ${radius} 0 0 ${sweep} ${p2[0]} ${p2[1]}`;
      const labelOffset = 1.4;
      const mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
      const labelEl = r.label
        ? `<text x="${center[0] + (mid[0] - center[0]) * labelOffset}" y="${center[1] + (mid[1] - center[1]) * labelOffset}" font-size="10" fill="${r.color ?? accent}">${escapeXml(r.label)}</text>`
        : "";
      return `<path d="${d}" stroke="${r.color ?? accent}" stroke-width="1.2" fill="none"/>${labelEl}`;
    }
    case "lengthLabel": {
      const a = getRaw(r.from);
      const b = getRaw(r.to);
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const projA = project(a);
      const projB = project(b);
      const mid: Pt = [(projA[0] + projB[0]) / 2, (projA[1] + projB[1]) / 2];
      const text = `${r.prefix ?? ""}${length.toFixed(r.digits ?? 2)}`;
      return `<text x="${mid[0] + (r.dx ?? 0)}" y="${mid[1] + (r.dy ?? -4)}" font-size="10" text-anchor="middle" fill="${r.color ?? accent}">${escapeXml(text)}</text>`;
    }
    default:
      return "";
  }
}

function animationToSvgString(
  anim: FigureAnimation,
  tValue?: number,
  highlight?: Set<string>,
): string {
  const span = anim.param.max - anim.param.min;
  const raw = tValue ?? anim.param.default;
  const clamped = Math.min(anim.param.max, Math.max(anim.param.min, raw));
  const tNorm = span > 0 ? (clamped - anim.param.min) / span : 0;
  const pts = new Map<string, Pt>();
  for (const [k, v] of Object.entries(anim.points)) pts.set(k, v as Pt);
  for (const [name, spec] of Object.entries(anim.computed)) {
    try {
      pts.set(name, computePointPlain(spec, pts, tNorm));
    } catch {
      pts.set(name, [0, 0]);
    }
  }
  const SCALE = 30;
  const padding = 16;
  const W = anim.viewBox.w * SCALE + padding * 2;
  const H = anim.viewBox.h * SCALE + padding * 2;
  const project = (p: Pt): Pt => [
    p[0] * SCALE + padding,
    (anim.viewBox.h - p[1]) * SCALE + padding,
  ];
  const get = (n: string): Pt => project(pts.get(n) ?? [0, 0]);
  const getRaw = (n: string): Pt => pts.get(n) ?? [0, 0];
  const body = anim.render
    .map((r: FigureRender) => renderItemSvg(r, get, getRaw, project, highlight))
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
}

function svgToDataUrl(svg: string): string {
  const withNs = svg.includes("xmlns=")
    ? svg
    : svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  const encoded =
    typeof window !== "undefined" && typeof window.btoa === "function"
      ? window.btoa(unescape(encodeURIComponent(withNs)))
      : "";
  return `data:image/svg+xml;base64,${encoded}`;
}

function extractSvgViewBox(svg: string): { w: number; h: number } | null {
  const vb = svg.match(/viewBox\s*=\s*"([^"]+)"/i);
  if (vb) {
    const parts = vb[1].split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { w: parts[2], h: parts[3] };
    }
  }
  const wm = svg.match(/<svg[^>]*\swidth\s*=\s*"([\d.]+)/i);
  const hm = svg.match(/<svg[^>]*\sheight\s*=\s*"([\d.]+)/i);
  if (wm && hm) {
    const w = Number(wm[1]);
    const h = Number(hm[1]);
    if (w > 0 && h > 0) return { w, h };
  }
  return null;
}

async function drawFigure(
  ctx: CanvasRenderingContext2D,
  problem: BankProblem,
  box: { x: number; y: number; w: number; h: number },
  tOverride?: number,
  highlight?: Set<string>,
): Promise<void> {
  let svg: string | null = null;
  if (problem.figureSvg && problem.figureSvg.trim()) {
    svg = problem.figureSvg;
  } else if (problem.animation) {
    try {
      svg = animationToSvgString(problem.animation, tOverride, highlight);
    } catch (err) {
      console.warn("ShareCard: failed to render animation as SVG", err);
    }
  }
  if (!svg) return;

  // background panel
  ctx.save();
  ctx.fillStyle = "#fafafa";
  roundRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fill();
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1;
  roundRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.stroke();
  ctx.restore();

  let img: HTMLImageElement;
  try {
    img = await loadImage(svgToDataUrl(svg));
  } catch (err) {
    console.warn("ShareCard: figure image failed to load", err);
    return;
  }

  const vb = extractSvgViewBox(svg);
  const naturalW =
    img.naturalWidth || img.width || (vb ? vb.w : box.w);
  const naturalH =
    img.naturalHeight || img.height || (vb ? vb.h : box.h);
  const inner = { w: box.w - 16, h: box.h - 16 };
  const scale = Math.min(inner.w / naturalW, inner.h / naturalH);
  const drawW = naturalW * scale;
  const drawH = naturalH * scale;
  const dx = box.x + (box.w - drawW) / 2;
  const dy = box.y + (box.h - drawH) / 2;
  try {
    ctx.drawImage(img, dx, dy, drawW, drawH);
  } catch (err) {
    console.warn("ShareCard: drawImage failed", err);
  }
}

async function renderCardPng(
  problem: BankProblem,
  shareUrl: string,
  tOverride?: number,
  highlight?: Set<string>,
  hintMessage?: string,
): Promise<string> {
  if (typeof document === "undefined") {
    throw new Error("Card rendering is only available on web");
  }
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot get 2d context");

  // Background
  const grad = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  grad.addColorStop(0, "#fef9f1");
  grad.addColorStop(1, "#eef4ff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Inner panel
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 28, 28, CARD_WIDTH - 56, CARD_HEIGHT - 56, 24);
  ctx.fill();

  // Brand
  ctx.fillStyle = "#7c4dff";
  ctx.font = "700 22px system-ui, -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("一诺探数 · 动画练习", 56, 76);

  // 题号
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 14px system-ui, -apple-system, sans-serif";
  ctx.fillText(`题号 ${problem.id}`, 56, 100);

  // Tag row
  const tagX = 56;
  const tagY = 128;
  const tags = [
    { text: problem.type, color: "#e88cb6" },
    { text: `${problem.year}`, color: "#e6c14b" },
    { text: problem.region, color: "#7fb8e8" },
  ];
  let cursor = tagX;
  ctx.font = "600 13px system-ui, sans-serif";
  for (const t of tags) {
    const w = ctx.measureText(t.text).width + 20;
    ctx.fillStyle = t.color + "33";
    roundRect(ctx, cursor, tagY, w, 26, 13);
    ctx.fill();
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 1;
    roundRect(ctx, cursor, tagY, w, 26, 13);
    ctx.stroke();
    ctx.fillStyle = "#374151";
    ctx.fillText(t.text, cursor + 10, tagY + 18);
    cursor += w + 8;
  }

  // 题面
  const hasFigure = Boolean(
    (problem.figureSvg && problem.figureSvg.trim()) || problem.animation,
  );
  ctx.fillStyle = "#1f2937";
  ctx.font = "500 20px system-ui, -apple-system, 'PingFang SC', sans-serif";
  const cleanPrompt = stripLatex(problem.prompt);
  // When a figure is shown, narrow the prompt so it doesn't overlap the
  // figure box on the right; otherwise keep the original wide layout.
  const promptMaxWidth = hasFigure ? 280 : CARD_WIDTH - 220;
  const lines = wrapLines(ctx, cleanPrompt, promptMaxWidth, 2);
  let ty = 190;
  for (const line of lines) {
    ctx.fillText(line, 56, ty);
    ty += 30;
  }

  // Figure thumbnail (figureSvg or animation frame at default / hint t)
  if (hasFigure) {
    await drawFigure(
      ctx,
      problem,
      { x: 350, y: 178, w: 130, h: 130 },
      tOverride,
      highlight,
    );
  }

  // QR code
  const qrDataUrl = await QRCode.toDataURL(shareUrl, {
    margin: 1,
    width: 180,
    color: { dark: "#1f2937", light: "#ffffff" },
  });
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, CARD_WIDTH - 220, 140, 160, 160);

  // QR caption
  ctx.fillStyle = "#64748b";
  ctx.font = "500 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("扫码打开同一题", CARD_WIDTH - 140, 320);
  ctx.textAlign = "left";

  // Hint message (前 30 字), 仅当切到关键帧并且 hint 有 message 时显示
  if (hintMessage && hintMessage.trim()) {
    const trimmed = hintMessage.trim();
    const snippet =
      trimmed.length > 30 ? trimmed.slice(0, 30) + "…" : trimmed;
    ctx.fillStyle = "#7c4dff";
    ctx.font = "600 12px system-ui, -apple-system, 'PingFang SC', sans-serif";
    ctx.fillText(`提示:${snippet}`, 56, CARD_HEIGHT - 80);
  }

  // Footer link
  ctx.fillStyle = "#475569";
  ctx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  const linkText = shareUrl.length > 70 ? shareUrl.slice(0, 67) + "…" : shareUrl;
  ctx.fillText(linkText, 56, CARD_HEIGHT - 60);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 11px system-ui, sans-serif";
  ctx.fillText("长按或右键图片可保存到本地", 56, CARD_HEIGHT - 40);

  return canvas.toDataURL("image/png");
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("QR image failed to load"));
    img.src = src;
  });
}

export function ShareCardModal({
  visible,
  onClose,
  problem,
  shareUrl,
  shortInfo,
  onShortInfoChange,
}: Props): React.ReactElement {
  const colors = useColors();
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 别名管理小面板状态。本地题(user- 前缀)不在服务端，所以不显示别名功能。
  const aliasSupported = !problem.id.startsWith("user-");
  const [aliasInput, setAliasInput] = useState<string>("");
  const [aliasBusy, setAliasBusy] = useState(false);
  const [aliasError, setAliasError] = useState<string | null>(null);
  // 服务端推荐的 2-3 条易记别名(已过滤被占用的);仅在题目尚未设别名时拉取。
  const [aliasSuggestions, setAliasSuggestions] = useState<string[]>([]);
  const [aliasSuggestLoading, setAliasSuggestLoading] = useState(false);

  // 模态框打开 / 切换题目时，把输入框同步成当前已有的别名（便于直接编辑）。
  useEffect(() => {
    if (!visible) return;
    setAliasInput(shortInfo?.alias ?? "");
    setAliasError(null);
  }, [visible, shortInfo?.alias, problem.id]);

  // 没有别名时,拉取服务端推荐的候选;有别名(或不支持)时清空,免得撞 UI。
  useEffect(() => {
    if (!visible || !aliasSupported) {
      setAliasSuggestions([]);
      return;
    }
    if (shortInfo?.alias) {
      setAliasSuggestions([]);
      return;
    }
    let cancelled = false;
    setAliasSuggestLoading(true);
    fetchBankAliasSuggestions(problem.id)
      .then((r) => {
        if (!cancelled) setAliasSuggestions(r.suggestions ?? []);
      })
      .catch(() => {
        // 候选只是锦上添花,失败就静默忽略,不打扰老师正常输入流程。
        if (!cancelled) setAliasSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setAliasSuggestLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, aliasSupported, problem.id, shortInfo?.alias]);

  const saveAlias = async (): Promise<void> => {
    const next = aliasInput.trim().toLowerCase();
    if (!next) {
      setAliasError("请输入别名");
      return;
    }
    if (next === shortInfo?.alias) {
      flash("别名未变化");
      return;
    }
    setAliasBusy(true);
    setAliasError(null);
    try {
      const info = await setBankShortLinkAlias(problem.id, next);
      onShortInfoChange(info);
      setAliasInput(info.alias ?? "");
      flash("别名已保存");
    } catch (err) {
      const msg =
        err instanceof AiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "保存失败";
      setAliasError(msg);
    } finally {
      setAliasBusy(false);
    }
  };

  const clearAlias = async (): Promise<void> => {
    if (!shortInfo?.alias) {
      setAliasInput("");
      return;
    }
    setAliasBusy(true);
    setAliasError(null);
    try {
      const info = await removeBankShortLinkAlias(problem.id);
      onShortInfoChange(info);
      setAliasInput("");
      flash("别名已删除");
    } catch (err) {
      const msg =
        err instanceof AiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "删除失败";
      setAliasError(msg);
    } finally {
      setAliasBusy(false);
    }
  };

  const isWeb = Platform.OS === "web";

  // 第一个 hint(按 whenT 排序)；只有动画题且存在 hints 时才有意义。
  // 静态 figureSvg 题不参与切换。
  const firstHint = useMemo(() => {
    const hints = problem.animation?.hints;
    if (!problem.animation || !hints || hints.length === 0) return null;
    const sorted = [...hints].sort((a, b) => a.whenT - b.whenT);
    return sorted[0] ?? null;
  }, [problem.animation]);

  const firstHintT = firstHint?.whenT ?? null;
  const canSwitchFrame = firstHintT !== null;
  const [frameMode, setFrameMode] = useState<"default" | "hint">(
    canSwitchFrame ? "hint" : "default",
  );

  // 切换题目时重置帧选择
  useEffect(() => {
    setFrameMode(canSwitchFrame ? "hint" : "default");
  }, [problem.id, canSwitchFrame]);

  const tOverride =
    frameMode === "hint" && firstHintT !== null ? firstHintT : undefined;
  const highlightSet = useMemo<Set<string> | undefined>(() => {
    if (frameMode !== "hint" || !firstHint?.highlight?.length) return undefined;
    return new Set(firstHint.highlight);
  }, [frameMode, firstHint]);
  const hintMessage =
    frameMode === "hint" ? (firstHint?.message ?? undefined) : undefined;

  useEffect(() => {
    if (!visible) {
      setPngUrl(null);
      setError(null);
      return;
    }
    if (!isWeb) return;
    let cancelled = false;
    setBusy(true);
    setError(null);
    renderCardPng(problem, shareUrl, tOverride, highlightSet, hintMessage)
      .then((url) => {
        if (!cancelled) setPngUrl(url);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "卡片生成失败");
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, problem, shareUrl, isWeb, tOverride, highlightSet, hintMessage]);

  const flash = (msg: string): void => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1600);
  };

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const copyText = async (text: string, label: string): Promise<void> => {
    try {
      await Clipboard.setStringAsync(text);
      flash(`${label}已复制`);
    } catch {
      flash("复制失败,请手动选中");
    }
  };

  const downloadPng = (): void => {
    if (!pngUrl || typeof document === "undefined") return;
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = `mathsai-${problem.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    flash("图片已开始下载");
  };

  const systemShare = async (): Promise<void> => {
    if (isWeb) {
      const nav = window.navigator as Navigator & {
        share?: (data: ShareData) => Promise<void>;
      };
      if (typeof nav.share === "function") {
        try {
          await nav.share({
            title: `一诺探数 题号 ${problem.id}`,
            text: stripLatex(problem.prompt).slice(0, 60),
            url: shareUrl,
          });
          return;
        } catch {
          // user cancelled — fall through to copy
        }
      }
      await copyText(shareUrl, "链接");
      return;
    }
    try {
      await Share.share({
        message: `${stripLatex(problem.prompt).slice(0, 60)}\n${shareUrl}`,
        url: shareUrl,
        title: `一诺探数 题号 ${problem.id}`,
      });
    } catch {
      flash("分享已取消");
    }
  };

  const previewSize = useMemo(() => {
    const maxW = 320;
    const ratio = CARD_HEIGHT / CARD_WIDTH;
    return { width: maxW, height: maxW * ratio };
  }, []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>
              分享这道题
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Feather name="x" size={20} color={colors.mutedForeground} />
            </Pressable>
          </View>

          {canSwitchFrame && isWeb ? (
            <View style={styles.frameToggleRow}>
              <FrameToggleBtn
                label="初始帧"
                active={frameMode === "default"}
                onPress={() => setFrameMode("default")}
                colors={colors}
              />
              <FrameToggleBtn
                label={`关键帧 t=${(firstHintT ?? 0).toFixed(2)}`}
                active={frameMode === "hint"}
                onPress={() => setFrameMode("hint")}
                colors={colors}
              />
            </View>
          ) : null}

          <View style={styles.previewBox}>
            {!isWeb ? (
              <View
                style={[
                  styles.fallbackPreview,
                  previewSize,
                  { borderColor: colors.border },
                ]}
              >
                <Text
                  style={{
                    color: colors.mutedForeground,
                    fontSize: 12,
                    textAlign: "center",
                    paddingHorizontal: 16,
                  }}
                >
                  在浏览器中打开本页可生成可下载的分享卡片图。当前在 App
                  内,直接使用下方按钮分享链接即可。
                </Text>
              </View>
            ) : busy ? (
              <View style={[styles.fallbackPreview, previewSize]}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : error ? (
              <View
                style={[
                  styles.fallbackPreview,
                  previewSize,
                  { borderColor: colors.destructive },
                ]}
              >
                <Text style={{ color: colors.destructive, fontSize: 12 }}>
                  {error}
                </Text>
              </View>
            ) : pngUrl ? (
              <Image
                source={{ uri: pngUrl }}
                style={[previewSize, { borderRadius: 12 }]}
                resizeMode="contain"
                accessibilityLabel="分享卡片预览,长按或右键可保存"
              />
            ) : null}
          </View>

          <Text
            style={[styles.hint, { color: colors.mutedForeground }]}
            numberOfLines={2}
          >
            {isWeb
              ? "长按图片(移动端)或右键(桌面)即可保存为图片;也可以直接点击下方按钮。"
              : "App 内可直接调起系统分享菜单将链接转给同学。"}
          </Text>

          <View style={styles.linkRow}>
            <Text
              style={[styles.linkText, { color: colors.foreground }]}
              numberOfLines={1}
            >
              {shareUrl}
            </Text>
          </View>

          {aliasSupported ? (
            <View
              style={[
                styles.aliasPanel,
                { borderColor: colors.border, backgroundColor: colors.muted },
              ]}
            >
              <View style={styles.aliasHeader}>
                <Feather name="edit-3" size={12} color={colors.mutedForeground} />
                <Text
                  style={{
                    fontSize: 11,
                    color: colors.mutedForeground,
                    fontWeight: "600",
                  }}
                >
                  易记别名(可选,3-30 位小写英数 / 短横线)
                </Text>
              </View>
              <View style={styles.aliasInputRow}>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.mutedForeground,
                    fontFamily:
                      Platform.OS === "ios" ? "Menlo" : "monospace",
                  }}
                >
                  /s/
                </Text>
                <TextInput
                  value={aliasInput}
                  onChangeText={(t) =>
                    setAliasInput(t.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                  }
                  placeholder="jiangjun-yinma"
                  placeholderTextColor={colors.mutedForeground}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!aliasBusy}
                  maxLength={30}
                  style={[
                    styles.aliasInput,
                    {
                      color: colors.foreground,
                      borderColor: aliasError
                        ? colors.destructive
                        : colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                />
                <Pressable
                  onPress={saveAlias}
                  disabled={aliasBusy}
                  style={({ pressed }) => [
                    styles.aliasBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: aliasBusy ? 0.5 : pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: colors.primaryForeground,
                      fontSize: 11,
                      fontWeight: "600",
                    }}
                  >
                    保存
                  </Text>
                </Pressable>
                {shortInfo?.alias ? (
                  <Pressable
                    onPress={clearAlias}
                    disabled={aliasBusy}
                    style={({ pressed }) => [
                      styles.aliasBtn,
                      {
                        backgroundColor: "transparent",
                        borderWidth: 1,
                        borderColor: colors.border,
                        opacity: aliasBusy ? 0.5 : pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: colors.mutedForeground,
                        fontSize: 11,
                        fontWeight: "600",
                      }}
                    >
                      删除
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              {!shortInfo?.alias &&
              (aliasSuggestLoading || aliasSuggestions.length > 0) ? (
                <View style={{ gap: 4 }}>
                  <Text
                    style={{ color: colors.mutedForeground, fontSize: 11 }}
                  >
                    {aliasSuggestLoading ? "正在生成候选…" : "试试这些别名:"}
                  </Text>
                  <View style={styles.suggestionRow}>
                    {aliasSuggestions.map((s) => (
                      <Pressable
                        key={s}
                        onPress={() => {
                          setAliasInput(s);
                          setAliasError(null);
                        }}
                        disabled={aliasBusy}
                        style={({ pressed }) => [
                          styles.suggestionChip,
                          {
                            borderColor: colors.primary,
                            backgroundColor: pressed
                              ? colors.primary + "22"
                              : "transparent",
                            opacity: aliasBusy ? 0.5 : 1,
                          },
                        ]}
                        accessibilityLabel={`使用建议别名 ${s}`}
                      >
                        <Text
                          style={{
                            color: colors.primary,
                            fontSize: 11,
                            fontWeight: "600",
                            fontFamily:
                              Platform.OS === "ios" ? "Menlo" : "monospace",
                          }}
                        >
                          {s}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
              {aliasError ? (
                <Text style={{ color: colors.destructive, fontSize: 11 }}>
                  {aliasError}
                </Text>
              ) : shortInfo?.alias ? (
                <View style={{ gap: 2 }}>
                  <Text
                    style={{ color: colors.mutedForeground, fontSize: 11 }}
                  >
                    {`当前别名: ${shortInfo.alias}(随机短码 ${shortInfo.code} 仍然可用)`}
                  </Text>
                  <Text
                    style={{
                      color: colors.foreground,
                      fontSize: 11,
                      fontWeight: "600",
                    }}
                  >
                    {`📈 该别名链接已被打开 ${shortInfo.aliasViews ?? 0} 次` +
                      (shortInfo.codeViews > 0
                        ? `(随机短码另被打开 ${shortInfo.codeViews} 次)`
                        : "")}
                  </Text>
                </View>
              ) : shortInfo ? (
                <Text
                  style={{ color: colors.mutedForeground, fontSize: 11 }}
                >
                  {`未设置别名,默认随机短码: ${shortInfo.code}` +
                    (shortInfo.codeViews > 0
                      ? `(已被打开 ${shortInfo.codeViews} 次)`
                      : "")}
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.buttonRow}>
            {isWeb ? (
              <ActionBtn
                icon="download"
                label="下载 PNG"
                onPress={downloadPng}
                disabled={!pngUrl}
                bg={colors.primary}
                fg={colors.primaryForeground}
              />
            ) : null}
            <ActionBtn
              icon="share-2"
              label={isWeb ? "系统分享" : "分享链接"}
              onPress={systemShare}
              bg={colors.nodeMint}
              fg="#143524"
            />
            <ActionBtn
              icon="link"
              label="复制链接"
              onPress={() => copyText(shareUrl, "链接")}
              bg={colors.nodeSky}
              fg="#0c2742"
            />
            <ActionBtn
              icon="hash"
              label="复制题号"
              onPress={() => copyText(problem.id, "题号")}
              bg={colors.nodePeach}
              fg="#3a2210"
            />
          </View>

          {toast ? (
            <View
              style={[styles.toast, { backgroundColor: colors.foreground }]}
            >
              <Text style={{ color: colors.background, fontSize: 12 }}>
                {toast}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function FrameToggleBtn({
  label,
  active,
  onPress,
  colors,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useColors>;
}): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.frameToggleBtn,
        {
          backgroundColor: active ? colors.primary : "transparent",
          borderColor: active ? colors.primary : colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text
        style={{
          color: active ? colors.primaryForeground : colors.mutedForeground,
          fontSize: 12,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function ActionBtn({
  icon,
  label,
  onPress,
  disabled,
  bg,
  fg,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  bg: string;
  fg: string;
}): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.actionBtn,
        {
          backgroundColor: bg,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <Feather name={icon} size={13} color={fg} />
      <Text style={{ color: fg, fontSize: 12, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  sheet: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  previewBox: { alignItems: "center", justifyContent: "center" },
  fallbackPreview: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
  },
  hint: { fontSize: 11, lineHeight: 16 },
  linkRow: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "rgba(148, 163, 184, 0.18)",
  },
  linkText: { fontSize: 12, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" },
  buttonRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  aliasPanel: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  aliasHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  aliasInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  aliasInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: Platform.OS === "ios" ? 8 : 4,
    fontSize: 12,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    minWidth: 0,
  },
  aliasBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  suggestionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  suggestionChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  frameToggleRow: {
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
  },
  frameToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  toast: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
});
