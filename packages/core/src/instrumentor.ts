import type { Node } from 'acorn';
import { parse } from 'acorn';
import * as walk from 'acorn-walk';
import type { TraceLimits } from './types.js';
import { DEFAULT_TRACE_LIMITS } from './types.js';

/** Structured syntax / policy error. Instrumentation never executes partial code. */
export class InstrumentSyntaxError extends Error {
  readonly line: number;
  readonly column: number;

  constructor(message: string, line: number, column: number) {
    super(message);
    this.name = 'InstrumentSyntaxError';
    this.line = line;
    this.column = column;
  }
}

export class SourceTooLargeError extends Error {
  constructor(bytes: number, max: number) {
    super(`Source is ${bytes} bytes; maxSourceBytes is ${max}`);
    this.name = 'SourceTooLargeError';
  }
}

export interface InstrumentedSource {
  /** Rewritten JavaScript. Line numbers match the (type-stripped) input. */
  code: string;
  /** Number of rewrite edits (functions + loops + catch clauses). */
  editCount: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyNode = Node & { [key: string]: any };

interface Edit {
  pos: number;
  text: string;
  kind: 'open' | 'close';
  depth: number;
  /** Edits created for the same AST node share a group (an empty block puts its open and close at one offset). */
  group: number;
}

export function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) bytes += 1;
    else if (c < 0x800) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

/**
 * Strip TypeScript types. `typescript` is imported lazily so the pure
 * JavaScript path never pays its load cost.
 */
export interface StrippedSource {
  js: string;
  /** Map a 1-based generated (JS) line back to the 1-based original (TS) line. */
  mapLine: (generatedLine: number) => number;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Decode a source map `mappings` string into `lineMap[generatedLine0] = originalLine1`
 * using the first segment on each generated line. TypeScript re-prints code
 * (it drops blank lines and reflows statements), so this keeps `cue.line` honest.
 */
export function decodeLineMap(mappings: string): number[] {
  const lineMap: number[] = [];
  let srcLine = 0;
  const lines = mappings.split(';');
  for (const line of lines) {
    let first: number | undefined;
    if (line.length > 0) {
      for (const segment of line.split(',')) {
        const fields: number[] = [];
        let shift = 0;
        let value = 0;
        for (const ch of segment) {
          const digit = B64.indexOf(ch);
          if (digit < 0) break;
          value += (digit & 31) << shift;
          if (digit & 32) {
            shift += 5;
          } else {
            fields.push(value & 1 ? -(value >> 1) : value >> 1);
            value = 0;
            shift = 0;
          }
        }
        if (fields.length >= 4) {
          srcLine += fields[2] as number;
          // fields[1] (source index) and fields[3] (column) only matter for other consumers.
          if (first === undefined) first = srcLine + 1;
        }
      }
    }
    lineMap.push(first ?? 0);
  }
  return lineMap;
}

export async function stripTypeScript(source: string): Promise<StrippedSource> {
  const mod = (await import('typescript')) as unknown as { default?: typeof import('typescript') } & typeof import('typescript');
  const ts = mod.default ?? mod;
  const result = ts.transpileModule(source, {
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      removeComments: false,
      sourceMap: true,
      inlineSourceMap: false,
      newLine: ts.NewLineKind.LineFeed,
    },
  });
  const syntactic = (result.diagnostics ?? []).find((d) => d.category === ts.DiagnosticCategory.Error);
  if (syntactic) {
    let line = 1;
    let column = 0;
    if (syntactic.file && syntactic.start !== undefined) {
      const pos = syntactic.file.getLineAndCharacterOfPosition(syntactic.start);
      line = pos.line + 1;
      column = pos.character;
    }
    throw new InstrumentSyntaxError(ts.flattenDiagnosticMessageText(syntactic.messageText, '\n'), line, column);
  }
  let lineMap: number[] = [];
  if (result.sourceMapText) {
    try {
      const map = JSON.parse(result.sourceMapText) as { mappings?: string };
      lineMap = decodeLineMap(map.mappings ?? '');
    } catch {
      lineMap = [];
    }
  }
  const mapLine = (generatedLine: number): number => {
    for (let i = Math.min(generatedLine - 1, lineMap.length - 1); i >= 0; i--) {
      const mapped = lineMap[i];
      if (mapped) return mapped;
    }
    return Math.max(1, generatedLine);
  };
  return { js: result.outputText, mapLine };
}

export async function instrumentSource(
  source: string,
  language: 'typescript' | 'javascript',
  limits: TraceLimits = DEFAULT_TRACE_LIMITS,
): Promise<InstrumentedSource> {
  const bytes = utf8ByteLength(source);
  if (bytes > limits.maxSourceBytes) throw new SourceTooLargeError(bytes, limits.maxSourceBytes);
  if (language === 'typescript') {
    const stripped = await stripTypeScript(source);
    return instrumentJavaScript(stripped.js, stripped.mapLine);
  }
  return instrumentJavaScript(source);
}

function nameOfFunctionAt(ancestors: AnyNode[], index: number): string {
  const fn = ancestors[index];
  const parent = index > 0 ? ancestors[index - 1] : undefined;
  if (!fn) return '<anonymous>';
  if (fn.id && fn.id.type === 'Identifier') return String(fn.id.name);
  if (!parent) return '<anonymous>';
  switch (parent.type) {
    case 'VariableDeclarator':
      if (parent.id?.type === 'Identifier') return String(parent.id.name);
      break;
    case 'Property':
    case 'MethodDefinition':
    case 'PropertyDefinition': {
      const key = parent.key;
      if (key && !parent.computed) {
        if (key.type === 'Identifier') return String(key.name);
        if (key.type === 'PrivateIdentifier') return `#${String(key.name)}`;
        if (key.type === 'Literal') return String(key.value);
      }
      break;
    }
    case 'AssignmentExpression': {
      const left = parent.left;
      if (left?.type === 'Identifier') return String(left.name);
      if (left?.type === 'MemberExpression' && !left.computed && left.property?.type === 'Identifier') {
        return String(left.property.name);
      }
      break;
    }
    default:
      break;
  }
  return '<anonymous>';
}

function enclosingFunctionName(ancestors: AnyNode[]): string {
  for (let i = ancestors.length - 2; i >= 0; i--) {
    const n = ancestors[i];
    if (n && (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression')) {
      return nameOfFunctionAt(ancestors, i);
    }
  }
  return '<main>';
}

const lit = (value: string | number): string => JSON.stringify(value);

/** Rewrite already-JavaScript source. Uses text splicing, so line numbers are preserved. */
export function instrumentJavaScript(js: string, mapLine: (generatedLine: number) => number = (l) => l): InstrumentedSource {
  let ast: AnyNode;
  try {
    ast = parse(js, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      locations: true,
      preserveParens: true,
      allowReturnOutsideFunction: true,
    }) as AnyNode;
  } catch (err) {
    const e = err as { message?: string; loc?: { line: number; column: number } };
    throw new InstrumentSyntaxError(e.message ?? 'Syntax error', e.loc?.line ?? 1, e.loc?.column ?? 0);
  }

  const edits: Edit[] = [];
  let nextGroup = 0;

  const onFunction = (node: AnyNode, _state: unknown, ancestors: AnyNode[]): void => {
    const name = lit(nameOfFunctionAt(ancestors, ancestors.length - 1));
    const line = lit(mapLine(node.loc?.start.line ?? 1));
    const depth = ancestors.length;
    const group = nextGroup++;
    const body = node.body as AnyNode;
    const exitTail = `catch(__e){__et.thr(${name},${line},__e);throw __e;}finally{__et.exit(${name},${line});}`;
    if (body.type === 'BlockStatement') {
      edits.push({ pos: body.start + 1, text: `__et.enter(${name},${line});try{`, kind: 'open', depth, group });
      edits.push({ pos: body.end - 1, text: `}${exitTail}`, kind: 'close', depth, group });
    } else {
      edits.push({ pos: body.start, text: `{__et.enter(${name},${line});try{return(`, kind: 'open', depth, group });
      edits.push({ pos: body.end, text: `);}${exitTail}}`, kind: 'close', depth, group });
    }
  };

  const onLoop = (node: AnyNode, _state: unknown, ancestors: AnyNode[]): void => {
    const name = lit(enclosingFunctionName(ancestors));
    const line = lit(mapLine(node.loc?.start.line ?? 1));
    const depth = ancestors.length;
    const group = nextGroup++;
    const body = node.body as AnyNode;
    const tick = `__et.tick(${name},${line});`;
    if (body.type === 'BlockStatement') {
      edits.push({ pos: body.start + 1, text: tick, kind: 'open', depth, group });
    } else {
      edits.push({ pos: body.start, text: `{${tick}`, kind: 'open', depth, group });
      edits.push({ pos: body.end, text: '}', kind: 'close', depth, group });
    }
  };

  const onCatch = (node: AnyNode, _state: unknown, ancestors: AnyNode[]): void => {
    const depth = ancestors.length;
    const group = nextGroup++;
    const body = node.body as AnyNode;
    const param = node.param as AnyNode | null;
    if (!param) {
      edits.push({ pos: body.start, text: '(__ec)', kind: 'open', depth, group });
      edits.push({ pos: body.start + 1, text: 'if(__et.isLimit(__ec))throw __ec;', kind: 'open', depth, group });
    } else if (param.type === 'Identifier') {
      const id = String(param.name);
      edits.push({ pos: body.start + 1, text: `if(__et.isLimit(${id}))throw ${id};`, kind: 'open', depth, group });
    }
  };

  const onImport = (node: AnyNode): void => {
    throw new InstrumentSyntaxError(
      'Dynamic import() is not allowed in the EchoTrace sandbox',
      node.loc?.start.line ?? 1,
      node.loc?.start.column ?? 0,
    );
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const visitors: any = {
    Function: onFunction,
    ForStatement: onLoop,
    ForInStatement: onLoop,
    ForOfStatement: onLoop,
    WhileStatement: onLoop,
    DoWhileStatement: onLoop,
    CatchClause: onCatch,
    ImportExpression: onImport,
  };
  walk.ancestor(ast, visitors);

  edits.sort((a, b) => {
    if (a.pos !== b.pos) return a.pos - b.pos;
    if (a.group === b.group && a.kind !== b.kind) return a.kind === 'open' ? -1 : 1;
    if (a.kind !== b.kind) return a.kind === 'close' ? -1 : 1;
    // closes: deepest first; opens: shallowest first
    return a.kind === 'close' ? b.depth - a.depth : a.depth - b.depth;
  });

  let out = '';
  let cursor = 0;
  for (const edit of edits) {
    out += js.slice(cursor, edit.pos) + edit.text;
    cursor = edit.pos;
  }
  out += js.slice(cursor);
  return { code: out, editCount: edits.length };
}
