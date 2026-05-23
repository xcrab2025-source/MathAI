import katex from "katex";
import { useMemo, useState } from "react";
import {
  Platform,
  StyleSheet,
  View,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { WebView } from "react-native-webview";

import { useColors } from "@/hooks/useColors";
import { KATEX_CSS } from "./katexCss";

/**
 * Renders text with embedded LaTeX math. Supported delimiters:
 *   $...$  \(...\)         inline math
 *   $$...$$  \[...\]       display math
 *
 * On web KaTeX renders directly into a <div>; the KaTeX stylesheet is
 * lazily injected once into <head>. On iOS/Android each MathText becomes
 * a single auto-resizing WebView so fractions, exponents, integrals and
 * other LaTeX constructs render with real typography.
 */

let webCssInjected = false;
function ensureWebCss(): void {
  if (Platform.OS !== "web" || webCssInjected) return;
  if (typeof document === "undefined") return;
  const style = document.createElement("style");
  style.setAttribute("data-katex", "bundled");
  style.appendChild(document.createTextNode(KATEX_CSS));
  document.head.appendChild(style);
  webCssInjected = true;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type Token =
  | { type: "text"; content: string }
  | { type: "math"; content: string; display: boolean };

const MATH_RE =
  /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  MATH_RE.lastIndex = 0;
  while ((m = MATH_RE.exec(src)) !== null) {
    if (m.index > last) {
      tokens.push({ type: "text", content: src.slice(last, m.index) });
    }
    const display = !!(m[1] || m[2]);
    const content = m[1] ?? m[2] ?? m[3] ?? m[4] ?? "";
    tokens.push({ type: "math", display, content });
    last = MATH_RE.lastIndex;
  }
  if (last < src.length) {
    tokens.push({ type: "text", content: src.slice(last) });
  }
  return tokens;
}

function renderInnerHtml(src: string): string {
  return tokenize(src)
    .map((t) => {
      if (t.type === "text") {
        return escapeHtml(t.content).replace(/\n/g, "<br/>");
      }
      try {
        return katex.renderToString(t.content, {
          displayMode: t.display,
          throwOnError: false,
          output: "html",
          strict: "ignore",
        });
      } catch {
        return escapeHtml(t.content);
      }
    })
    .join("");
}

export function MathText({
  children,
  style,
  size = 14,
}: {
  children: string;
  style?: TextStyle;
  size?: number;
}): React.ReactElement {
  const colors = useColors();
  const html = useMemo(() => renderInnerHtml(children ?? ""), [children]);
  const color = (style?.color as string | undefined) ?? colors.foreground;

  if (Platform.OS === "web") {
    ensureWebCss();
    const flat = StyleSheet.flatten(style) as Record<string, unknown> | undefined;
    return (
      <div
        style={{
          color,
          fontSize: size,
          lineHeight: `${Math.round(size * 1.55)}px`,
          fontFamily: "Inter_400Regular, system-ui, sans-serif",
          wordBreak: "break-word",
          ...(flat as object),
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <NativeMathView html={html} color={color} size={size} style={style} />
  );
}

function NativeMathView({
  html,
  color,
  size,
  style,
}: {
  html: string;
  color: string;
  size: number;
  style?: TextStyle;
}): React.ReactElement {
  const [height, setHeight] = useState<number>(Math.round(size * 1.6));
  const doc = useMemo(
    () => buildDocument(html, color, size),
    [html, color, size],
  );
  return (
    <View style={[{ height, overflow: "hidden" }, style as ViewStyle]}>
      <WebView
        originWhitelist={["about:*"]}
        source={{ html: doc }}
        style={{ backgroundColor: "transparent", height }}
        containerStyle={{ backgroundColor: "transparent" }}
        javaScriptEnabled
        scalesPageToFit={false}
        scrollEnabled={false}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        automaticallyAdjustContentInsets={false}
        onMessage={(e) => {
          const h = parseFloat(e.nativeEvent.data);
          if (!Number.isNaN(h) && h > 0 && Math.abs(h - height) > 1) {
            setHeight(Math.ceil(h));
          }
        }}
      />
    </View>
  );
}

function buildDocument(html: string, color: string, size: number): string {
  const lh = Math.round(size * 1.55);
  return `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${KATEX_CSS}</style>
<style>
  html,body { margin:0; padding:0; background:transparent; color:${color};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    font-size:${size}px; line-height:${lh}px; word-break: break-word; overflow-wrap: anywhere; }
  .katex { font-size: 1.05em; }
  .katex-display { margin: 0.4em 0; overflow-x: auto; overflow-y: hidden; }
</style>
</head><body><div id="root">${html}</div>
<script>
  function postSize(){
    var h = document.documentElement.scrollHeight;
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(String(h));
  }
  window.addEventListener('load', function(){
    postSize();
    setTimeout(postSize, 100);
    setTimeout(postSize, 400);
  });
  if (window.ResizeObserver) new ResizeObserver(postSize).observe(document.body);
</script>
</body></html>`;
}
