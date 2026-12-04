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

/** Names that reach the browser globals: window, self, globalThis, document, top, parent. */
const GLOBALS = new Set(["window", "self", "globalThis", "document", "top", "parent", "frames"]);
/** Properties of `document` that hold the whole address, fragment included. */
const DOCUMENT_ADDRESS = new Set(["URL", "documentURI", "baseURI"]);

function propName(n: ts.Node): string | undefined {
  if (ts.isPropertyAccessExpression(n)) return n.name.text;
  if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression)) return n.argumentExpression.text;
  return undefined;
}

function objectOf(n: ts.PropertyAccessExpression | ts.ElementAccessExpression): ts.Expression {
  return n.expression;
}

/** `window`, `self`, `document`, `window.top`, `globalThis["parent"]`, and so on. */
function isGlobalish(e: ts.Expression): boolean {
  if (ts.isIdentifier(e)) return GLOBALS.has(e.text);
  const name = propName(e);
  return name !== undefined && GLOBALS.has(name);
}

function isDocument(e: ts.Expression): boolean {
  if (ts.isIdentifier(e)) return e.text === "document";
  return propName(e) === "document";
}

/** Names the file declares itself (variables, parameters, functions, imports), so a local `location` is not the global. */
function declaredNames(sf: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  const addBinding = (b: ts.BindingName) => {
    if (ts.isIdentifier(b)) names.add(b.text);
    else for (const el of b.elements) if (!ts.isOmittedExpression(el)) addBinding(el.name);
  };
  const visit = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n)) addBinding(n.name);
    if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name) names.add(n.name.text);
    if (ts.isImportSpecifier(n) || ts.isImportClause(n) || ts.isNamespaceImport(n)) if (n.name) names.add(n.name.text);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return names;
}

/** True when this identifier is a value reference, not a property name, key or declaration. */
function isValueReference(id: ts.Identifier): boolean {
  const p = id.parent;
  if (ts.isPropertyAccessExpression(p) && p.name === id) return false;
  if (ts.isQualifiedName(p) && p.right === id) return false;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isPropertyDeclaration(p)) && p.name === id) return false;
  if ((ts.isMethodDeclaration(p) || ts.isMethodSignature(p)) && p.name === id) return false;
  if (ts.isBindingElement(p) && p.propertyName === id) return false;
  if ((ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isBindingElement(p)) && p.name === id) return false;
  if (ts.isJsxAttribute(p) || ts.isTypeReferenceNode(p) || ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) return false;
  return true;
}

/** Every place in `code` that reads the browser address, as "line: text". Empty when none. */
export function addressReads(fileName: string, code: string): string[] {
  const kind = /\.[jt]sx$/.test(fileName) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, kind);
  const local = declaredNames(sf);
  const found: string[] = [];
  const hit = (n: ts.Node) => {
    const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    found.push(`${line}: ${n.getText(sf)}`);
  };

  const visit = (n: ts.Node) => {
    if (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) {
      const name = propName(n);
      const obj = objectOf(n);
      // window.location, document.location, self.location, window.top.location, globalThis["location"]
      if (name === "location" && isGlobalish(obj)) hit(n);
      // document.URL, document.documentURI, document.baseURI
      if (name !== undefined && DOCUMENT_ADDRESS.has(name) && isDocument(obj)) hit(n);
      // window.navigation (the Navigation API holds the current address)
      if (name === "navigation" && isGlobalish(obj)) hit(n);
    }
    // const { location } = window; const { URL } = document
    if (ts.isVariableDeclaration(n) && ts.isObjectBindingPattern(n.name) && n.initializer) {
      const init = n.initializer;
      for (const el of n.name.elements) {
        const key = el.propertyName ?? el.name;
        if (!ts.isIdentifier(key)) continue;
        if ((key.text === "location" || key.text === "navigation") && (isGlobalish(init) || ts.isIdentifier(init))) hit(el);
        if (DOCUMENT_ADDRESS.has(key.text) && isDocument(init)) hit(el);
      }
    }
    // A bare global: location.hash, location, navigation.currentEntry
    if (ts.isIdentifier(n) && (n.text === "location" || n.text === "navigation") && !local.has(n.text) && isValueReference(n)) {
      const p = n.parent;
      const objectIsGlobal = (ts.isPropertyAccessExpression(p) || ts.isElementAccessExpression(p)) && p.expression !== n && isGlobalish(p.expression);
      if (!objectIsGlobal) hit(n);
    }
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
