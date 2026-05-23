/**
 * Tiny safe expression parser for plotting input. Supports +, -, *, /, ^,
 * parentheses, and a handful of math functions. Variables: x (and y for 3D).
 *
 * Returns a function that evaluates the expression, or throws on parse error.
 */
type Token =
  | { type: "num"; value: number }
  | { type: "ident"; value: string }
  | { type: "op"; value: string }
  | { type: "lparen" }
  | { type: "rparen" }
  | { type: "comma" };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const c = input[i];
    if (c === " " || c === "\t" || c === "\n") {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < input.length && /[0-9.]/.test(input[j])) j++;
      tokens.push({ type: "num", value: Number(input.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      let j = i;
      while (j < input.length && /[a-zA-Z_0-9]/.test(input[j])) j++;
      tokens.push({ type: "ident", value: input.slice(i, j) });
      i = j;
      continue;
    }
    if ("+-*/^".includes(c)) {
      tokens.push({ type: "op", value: c });
      i++;
      continue;
    }
    if (c === "(") {
      tokens.push({ type: "lparen" });
      i++;
      continue;
    }
    if (c === ")") {
      tokens.push({ type: "rparen" });
      i++;
      continue;
    }
    if (c === ",") {
      tokens.push({ type: "comma" });
      i++;
      continue;
    }
    throw new Error(`Unexpected character: ${c}`);
  }
  return tokens;
}

const FUNCS: Record<string, (...a: number[]) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  abs: Math.abs,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  min: Math.min,
  max: Math.max,
  pow: Math.pow,
};

const CONSTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

class Parser {
  pos = 0;
  constructor(public tokens: Token[]) {}
  peek(): Token | undefined {
    return this.tokens[this.pos];
  }
  consume(): Token {
    return this.tokens[this.pos++];
  }
  parseExpr(env: Record<string, number>): number {
    return this.parseAdd(env);
  }
  parseAdd(env: Record<string, number>): number {
    let left = this.parseMul(env);
    while (true) {
      const t = this.peek();
      if (t?.type === "op" && (t.value === "+" || t.value === "-")) {
        this.consume();
        const right = this.parseMul(env);
        left = t.value === "+" ? left + right : left - right;
      } else break;
    }
    return left;
  }
  parseMul(env: Record<string, number>): number {
    let left = this.parsePow(env);
    while (true) {
      const t = this.peek();
      if (t?.type === "op" && (t.value === "*" || t.value === "/")) {
        this.consume();
        const right = this.parsePow(env);
        left = t.value === "*" ? left * right : left / right;
      } else break;
    }
    return left;
  }
  parsePow(env: Record<string, number>): number {
    const left = this.parseUnary(env);
    const t = this.peek();
    if (t?.type === "op" && t.value === "^") {
      this.consume();
      const right = this.parsePow(env);
      return Math.pow(left, right);
    }
    return left;
  }
  parseUnary(env: Record<string, number>): number {
    const t = this.peek();
    if (t?.type === "op" && (t.value === "+" || t.value === "-")) {
      this.consume();
      const v = this.parseUnary(env);
      return t.value === "-" ? -v : v;
    }
    return this.parseAtom(env);
  }
  parseAtom(env: Record<string, number>): number {
    const t = this.consume();
    if (!t) throw new Error("Unexpected end of input");
    if (t.type === "num") return t.value;
    if (t.type === "lparen") {
      const v = this.parseExpr(env);
      const close = this.consume();
      if (close.type !== "rparen") throw new Error("Expected )");
      return v;
    }
    if (t.type === "ident") {
      if (this.peek()?.type === "lparen") {
        this.consume(); // (
        const args: number[] = [];
        if (this.peek()?.type !== "rparen") {
          args.push(this.parseExpr(env));
          while (this.peek()?.type === "comma") {
            this.consume();
            args.push(this.parseExpr(env));
          }
        }
        const close = this.consume();
        if (close?.type !== "rparen") throw new Error("Expected )");
        const fn = FUNCS[t.value];
        if (!fn) throw new Error(`Unknown function ${t.value}`);
        return fn(...args);
      }
      if (t.value in env) return env[t.value];
      if (t.value in CONSTS) return CONSTS[t.value];
      throw new Error(`Unknown variable ${t.value}`);
    }
    throw new Error("Unexpected token");
  }
}

export function compile(
  expr: string,
  vars: string[],
): (...vals: number[]) => number {
  const tokens = tokenize(expr.replace(/\*\*/g, "^"));
  return (...vals: number[]) => {
    const env: Record<string, number> = {};
    vars.forEach((v, i) => {
      env[v] = vals[i];
    });
    const parser = new Parser(tokens);
    return parser.parseExpr(env);
  };
}

export type PiecewisePart = {
  expr: string;
  condition: string; // simple: "x>0", "x<=0"
};

export function parsePiecewise(input: string): PiecewisePart[] {
  // Format: "f(x)=|x-11|,x>0;f(x)=-x^2-2x,x<=0"
  const parts = input
    .split(/[;,，；]/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Re-pair: every pair of segments forms (expr, cond)
  const result: PiecewisePart[] = [];
  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i];
    if (seg.includes("=")) {
      // expression
      const expr = seg.split("=")[1].replace(/\|([^|]+)\|/g, "abs($1)");
      const cond = parts[i + 1] ?? "x";
      result.push({ expr, condition: cond });
      i++;
    }
  }
  return result;
}

export function evalPiecewise(
  parts: PiecewisePart[],
  x: number,
): number | null {
  for (const p of parts) {
    const cond = p.condition;
    let pass = true;
    const m = cond.match(/x\s*(<=|>=|<|>|=)\s*(-?\d+(?:\.\d+)?)/);
    if (m) {
      const op = m[1];
      const v = Number(m[2]);
      if (op === "<") pass = x < v;
      else if (op === ">") pass = x > v;
      else if (op === "<=") pass = x <= v;
      else if (op === ">=") pass = x >= v;
      else pass = Math.abs(x - v) < 1e-9;
    }
    if (pass) {
      try {
        return compile(p.expr, ["x"])(x);
      } catch {
        return null;
      }
    }
  }
  return null;
}
