import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import ts from "typescript";

// Ticket 7: a page inside RoleGate must show only the "#" link the gate checked
// (useCheckedHash), so a PBT officer can never see a KE-mode result the gate has not checked
// (ARCHITECTURE.md sections 5 and 12). So only RoleGate may read the browser address.
//
// The check parses each file with the TypeScript compiler and looks for real reads of the
// address, not for the word: text such as "Project location" or a `project.location` field is
// fine. It guards against accidents, not against code written to hide.

/** The one file allowed to read the address. */
const ALLOWED = normalize("src/app/components/RoleGate.tsx");

/** Browser globals that lead to the window or the document. Only globals when the file does not declare its own. */
const ROOTS = new Set(["window", "self", "globalThis", "document", "top", "parent", "frames", "opener"]);
/** Properties of a window that lead to another window or the document: window.top, window.opener, ... */
const WINDOW_PROPS = new Set(["window", "self", "globalThis", "document", "top", "parent", "frames", "opener"]);
/** Properties of `document` that hold the whole address, fragment included. */
const DOCUMENT_ADDRESS = new Set(["URL", "documentURI", "baseURI"]);
/** Window properties that hold the address: location, and the Navigation API. */
const WINDOW_ADDRESS = new Set(["location", "navigation"]);

function propName(n: ts.Node): string | undefined {
  if (ts.isPropertyAccessExpression(n)) return n.name.text;
  if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression)) return n.argumentExpression.text;
  return undefined;
}

/** Looks through (x), x as T, <T>x, x!, x satisfies T. */
function strip(e: ts.Expression): ts.Expression {
  while (
    ts.isParenthesizedExpression(e) ||
    ts.isAsExpression(e) ||
    ts.isNonNullExpression(e) ||
    ts.isTypeAssertionExpression(e) ||
    ts.isSatisfiesExpression(e)
  ) {
    e = e.expression;
  }
  return e;
}

/** True when this identifier is a value reference, not a property name, key, declaration or type. */
function isValueReference(id: ts.Identifier): boolean {
  const p = id.parent;
  if (ts.isPropertyAccessExpression(p) && p.name === id) return false;
  if (ts.isQualifiedName(p) && p.right === id) return false;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isPropertyDeclaration(p)) && p.name === id) return false;
  if ((ts.isMethodDeclaration(p) || ts.isMethodSignature(p) || ts.isEnumMember(p)) && p.name === id) return false;
  if ((ts.isGetAccessor(p) || ts.isSetAccessor(p)) && p.name === id) return false;
  if (
    (ts.isEnumDeclaration(p) ||
      ts.isTypeAliasDeclaration(p) ||
      ts.isInterfaceDeclaration(p) ||
      ts.isModuleDeclaration(p) ||
      ts.isClassDeclaration(p) ||
      ts.isFunctionDeclaration(p)) &&
    p.name === id
  )
    return false;
  if (ts.isBindingElement(p) && p.propertyName === id) return false;
  if ((ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isBindingElement(p)) && p.name === id) return false;
  if (ts.isJsxAttribute(p) || ts.isTypeReferenceNode(p) || ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) return false;
  if (ts.isTypeOfExpression(p) || ts.isTypeQueryNode(p)) return false; // typeof location: a feature test, not a read
  return true;
}

/**
 * Every place in `code` that reads the browser address, as "line: text". Empty when none.
 *
 * Caught: window/self/top/parent/opener/frames[i]/document .location (casts and parentheses
 * included, and through an alias such as `const w = window`), a bare global `location`,
 * document.URL/documentURI/baseURI, the Navigation API, and those destructured.
 * Also caught: the "hashchange" event's newURL and oldURL, `c ? window : x`, `window || x`,
 * `(0, window)`, `f(w = window)`, and window properties destructured (`const { document } = window`).
 * Not caught (an accident guard, not a sandbox): computed keys such as window[k];
 * e.view.location, document.defaultView.location and el.ownerDocument.location; element.href;
 * performance entries; aliases made by assignment (`let w; w = window`) or from arrays or loops.
 * Names are tracked per file, not per scope: a bare `location` in a file that also declares its
 * own `location` is not flagged (window.location still is), and an alias such as `const w =
 * window` is not tracked if a parameter elsewhere in the file is also named `w`.
 */
export function addressReads(fileName: string, code: string): string[] {
  const kind = /\.[jt]sx$/.test(fileName) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, kind);

  // Names the file declares (variables, parameters, functions, classes, imports).
  const local = new Set<string>();
  const addBinding = (b: ts.BindingName) => {
    if (ts.isIdentifier(b)) local.add(b.text);
    else for (const el of b.elements) if (!ts.isOmittedExpression(el)) addBinding(el.name);
  };
  const collect = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n)) addBinding(n.name);
    if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name) local.add(n.name.text);
    if ((ts.isImportSpecifier(n) || ts.isImportClause(n) || ts.isNamespaceImport(n)) && n.name) local.add(n.name.text);
    ts.forEachChild(n, collect);
  };
  collect(sf);

  // Local names that hold a window or the document: const w = window; const d = window.document.
  const aliases = new Set<string>();
  const isWindowish = (e: ts.Expression): boolean => {
    e = strip(e);
    // c ? window : x, window || x, window ?? x, (0, window)
    if (ts.isConditionalExpression(e)) return isWindowish(e.whenTrue) || isWindowish(e.whenFalse);
    if (ts.isBinaryExpression(e)) {
      const op = e.operatorToken.kind;
      if (op === ts.SyntaxKind.CommaToken) return isWindowish(e.right);
      if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken || op === ts.SyntaxKind.AmpersandAmpersandToken)
        return isWindowish(e.left) || isWindowish(e.right);
    }
    if (ts.isIdentifier(e)) return aliases.has(e.text) || (ROOTS.has(e.text) && !local.has(e.text));
    if (ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e)) {
      const name = propName(e);
      if (name !== undefined && WINDOW_PROPS.has(name)) return isWindowish(e.expression);
      // window.frames[0], frames[0]
      if (ts.isElementAccessExpression(e) && ts.isNumericLiteral(e.argumentExpression)) return isWindowish(e.expression);
    }
    return false;
  };
  const isDocumentish = (e: ts.Expression): boolean => {
    e = strip(e);
    if (ts.isConditionalExpression(e)) return isDocumentish(e.whenTrue) || isDocumentish(e.whenFalse);
    if (ts.isIdentifier(e)) return (e.text === "document" && !local.has(e.text)) || aliases.has(e.text);
    return propName(e) === "document" && isWindowish((e as ts.PropertyAccessExpression).expression);
  };
  // Names a function parameter or destructured binding also uses: an alias with such a name is
  // not tracked, so `const w = window; function g(w: Row) { w.location }` is not flagged.
  const shadowed = new Set<string>();
  const collectShadowed = (n: ts.Node) => {
    if ((ts.isParameter(n) && !n.initializer) || (ts.isBindingElement(n) && ts.isIdentifier(n.name)))
      if (ts.isIdentifier(n.name)) shadowed.add(n.name.text);
    ts.forEachChild(n, collectShadowed);
  };
  collectShadowed(sf);

  let changed = true;
  const addAlias = (name: ts.BindingName) => {
    if (ts.isIdentifier(name) && !aliases.has(name.text)) {
      aliases.add(name.text);
      changed = true;
    }
  };
  // const { document } = window; const { top: t } = window; const { document: d } = window.top
  const aliasFromPattern = (pattern: ts.ObjectBindingPattern) => {
    for (const el of pattern.elements) {
      const key = el.propertyName ?? el.name;
      if (!ts.isIdentifier(key) || !WINDOW_PROPS.has(key.text)) continue;
      if (ts.isObjectBindingPattern(el.name)) aliasFromPattern(el.name);
      else addAlias(el.name);
    }
  };
  while (changed) {
    changed = false;
    const findAliases = (n: ts.Node) => {
      const decl = ts.isVariableDeclaration(n) || ts.isParameter(n) ? n : undefined; // includes f(w = window)
      if (decl && decl.initializer) {
        const windowish = isWindowish(decl.initializer);
        if (ts.isIdentifier(decl.name)) {
          const ok = ts.isParameter(decl) || !shadowed.has(decl.name.text);
          if (ok && (windowish || isDocumentish(decl.initializer))) addAlias(decl.name);
        } else if (ts.isObjectBindingPattern(decl.name) && windowish) {
          aliasFromPattern(decl.name);
        }
      }
      ts.forEachChild(n, findAliases);
    };
    findAliases(sf);
  }

  const found: string[] = [];
  const hit = (n: ts.Node) => {
    const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    found.push(`${line}: ${n.getText(sf)}`);
  };

  const visit = (n: ts.Node) => {
    if (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) {
      const name = propName(n);
      if (name !== undefined && WINDOW_ADDRESS.has(name) && isWindowish(n.expression)) hit(n);
      if (name !== undefined && DOCUMENT_ADDRESS.has(name) && isDocumentish(n.expression)) hit(n);
    }
    // const { location } = window; const { URL } = document; const { document: { URL } } = window
    if (ts.isVariableDeclaration(n) && ts.isObjectBindingPattern(n.name) && n.initializer) {
      const check = (pattern: ts.ObjectBindingPattern, from: "window" | "document") => {
        for (const el of pattern.elements) {
          const key = el.propertyName ?? el.name;
          if (!ts.isIdentifier(key)) continue;
          if (from === "window" && WINDOW_ADDRESS.has(key.text)) hit(el);
          if (from === "document" && DOCUMENT_ADDRESS.has(key.text)) hit(el);
          if (ts.isObjectBindingPattern(el.name)) {
            if (from === "window" && key.text === "document") check(el.name, "document");
            else if (from === "window" && WINDOW_PROPS.has(key.text)) check(el.name, "window");
          }
        }
      };
      if (isWindowish(n.initializer)) check(n.name, "window");
      if (isDocumentish(n.initializer)) check(n.name, "document");
    }
    // The "hashchange" event's newURL and oldURL hold the whole address.
    if (ts.isPropertyAccessExpression(n) && (n.name.text === "newURL" || n.name.text === "oldURL")) hit(n);
    // A bare global: location.hash, location, navigation.currentEntry
    if (ts.isIdentifier(n) && WINDOW_ADDRESS.has(n.text) && !local.has(n.text) && isValueReference(n)) hit(n);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return [...new Set(found)];
}

/** Every source file under src/, except the tests. */
function sourceFiles(): string[] {
  return readdirSync("src", { recursive: true, encoding: "utf8" })
    .map((f) => normalize(join("src", f)))
    .filter((f) => /\.(m|c)?[jt]sx?$/.test(f) && !f.startsWith(normalize("src/test/")) && statSync(f).isFile());
}

describe("address guard: what it catches", () => {
  const reads = (code: string) => addressReads("x.tsx", code);
  for (const code of [
    "export const h = window.location.hash;",
    "export const h = location.hash;",
    "export const l = location;",
    'const u = "//"; export const h = location.hash;',
    "export const { hash } = window.location;",
    "export const { location } = window;",
    "export const { location: l } = globalThis;",
    'export const h = new URL(window["location"].href).hash;',
    "export const h = document.location.hash;",
    "export const h = self.location.hash;",
    "export const h = window.top.location.hash;",
    "export const u = document.URL;",
    "export const u = document.URL.split('#')[1];",
    "export const u = new URL(document.baseURI).hash;",
    "export const u = document.documentURI;",
    "export const { URL } = document;",
    "export const n = window.navigation.currentEntry.url;",
    "export const n = navigation.currentEntry.url;",
    "export function F() { return <p>{window.location.hash}</p>; }",
    "export function F() { useEffect(() => { setH(location.hash); }); return null; }",
    "export const h = (window as any).location.hash;",
    "export const h = (window).location.hash;",
    "export const h = window!.location.hash;",
    "export const h = (window satisfies Window).location.hash;",
    "export const { location } = window as any;",
    "const w = window; export const h = w.location.hash;",
    "const d = window.document; export const u = d.URL;",
    "export const h = window.opener.location.hash;",
    "export const h = window.frames[0].location.hash;",
    "export const h = top.location.hash;",
    "export const h = typeof location !== 'undefined' && location.hash;",
    "const { document } = window; export const u = document.URL;",
    "const { document: d } = window; export const u = d.URL;",
    "export const { document: { URL } } = window;",
    "export const { top: { location } } = window;",
    "const w = c ? window : x; export const h = w.location.hash;",
    "const w = window || x; export const h = w.location.hash;",
    "export const h = (0, window).location.hash;",
    "export function f(w = window) { return w.location.hash; }",
    'window.addEventListener("hashchange", (e) => setH(e.newURL));',
  ]) {
    it(`flags: ${code}`, () => expect(reads(code), code).not.toEqual([]));
  }
});

describe("address guard: what it leaves alone", () => {
  const reads = (code: string) => addressReads("x.tsx", code);
  for (const code of [
    'export const s = "Project location";',
    "export const s = `${x} location`;",
    "export function F() { return <label>Project location</label>; }",
    "export function F() { return <input name=\"location\" aria-label=\"location\" />; }",
    "export const l = project.location;",
    'export const l = project["location"];',
    "export function F(p: { location: string }) { return p.location; }",
    "export function F({ location }: { location: string }) { return location; }",
    "const location = 'Shah Alam'; export const s = location;",
    "export interface P { location: string; hash: string }",
    "export const o = { location: 'x', hash: 1 };",
    "export const h = file.hash;",
    "export const h = useCheckedHash();",
    "// window.location.hash in a comment\nexport const x = 1;",
    "/* document.URL */ export const x = 1;",
    "export const s = useSearchParams().get('mode');",
    "export const u = new URL(next, 'https://sbsi.invalid').pathname;",
    "export const { location } = project;",
    "export function F(row: { location: string }) { const { location } = row; return location; }",
    "export const l = rows.map(({ location }) => location);",
    "export function F(window: { location: string }) { return window.location; }",
    "export const l = tree.parent.location;",
    "export const l = row.top.location;",
    "const parent = project.parent; export const l = parent.location;",
    "export const ok = typeof location !== 'undefined';",
    "export enum Field { location = 1 }",
    "export function F(p: { document: { URL: string } }) { return p.document.URL; }",
    "export class A { get location() { return 1; } }",
    "export const o = { get location() { return 1; } };",
    "export enum location { A }",
    "export type location = string;",
    "export interface location { a: string }",
    "const w = window; export function g(w: { location: string }) { return w.location; }",
    "export const { location, top, parent, document, URL } = row;",
  ]) {
    it(`allows: ${code}`, () => expect(reads(code), code).toEqual([]));
  }
});

describe("address guard on the code base", () => {
  const files = sourceFiles();

  it("scans the files it should", () => {
    for (const f of ["src/app/result/page.tsx", "src/app/login/page.tsx", "src/lib/access.ts", ALLOWED]) {
      expect(files, f).toContain(normalize(f));
    }
  });

  it("finds RoleGate reading the address, so the check itself works", () => {
    expect(addressReads(ALLOWED, readFileSync(ALLOWED, "utf8"))).not.toEqual([]);
  });

  it("lets only RoleGate read the address", () => {
    for (const f of files) {
      if (f === ALLOWED) continue;
      expect(addressReads(f, readFileSync(f, "utf8")), f).toEqual([]);
    }
  });

  it("has the result page read its link through useCheckedHash()", () => {
    const f = "src/app/result/page.tsx";
    const sf = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    let calls = 0;
    const visit = (n: ts.Node) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "useCheckedHash") calls++;
      ts.forEachChild(n, visit);
    };
    visit(sf);
    expect(calls).toBeGreaterThan(0);
  });

  it("parses every file without syntax errors, so a broken file cannot pass unseen", () => {
    for (const f of files) {
      const out = ts.transpileModule(readFileSync(f, "utf8"), {
        fileName: f,
        reportDiagnostics: true,
        compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext },
      });
      expect(out.diagnostics ?? [], f).toEqual([]);
    }
  });
});
