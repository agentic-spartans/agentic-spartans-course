// Word report without pandoc: adds the tool make_report_docx, which turns a run's report.md into report.docx
// inside OpenCode itself (its own JavaScript runtime and the vendored docx library), so the user installs nothing.
// Handles what report-writer.md asks for: headings, paragraphs with bold, italic, code and links, $math$ as Word
// equations, numbered and bulleted lists, pipe tables with a "Table:" caption, figures
// ![caption](path) from the run folder (PNG or JPEG), and code blocks. Tables and figures are numbered in order.
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import { join, relative, resolve, sep } from "node:path"
import {
  AlignmentType, BorderStyle, BuilderElement, Document, ExternalHyperlink, HeadingLevel, ImageRun, LevelFormat, Math as Equation, MathCurlyBrackets, MathFraction,
  MathRadical, MathRoundBrackets, MathRun, MathSquareBrackets, MathSubScript, MathSubSuperScript, MathSuperScript, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType, createMathAccentCharacter, createMathBase,
} from "../vendor/docx.mjs"

const MAX_WIDTH_PX = 576 // 6 inches at 96 pixels per inch
const PAGE_WIDTH = 9360 // text width of a US Letter page, in twentieths of a point
const LINE = 88 // characters that fit across it
const FONT = "Calibri"
const schema = (json) => ({ "~standard": { version: 1, vendor: "studio", validate: (value) => ({ value }),
  jsonSchema: { input: () => json, output: () => json } } })

function imageSize(buf) { // width and height from a PNG or JPEG header
  if (buf.readUInt32BE(0) === 0x89504e47) return { type: "png", w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i < buf.length - 9;) {
      if (buf[i] !== 0xff) { i++; continue }
      const marker = buf[i + 1], len = buf.readUInt16BE(i + 2)
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return { type: "jpg", w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) }
      i += 2 + len
    }
  }
  return null
}

const SYMBOLS = { alpha: "α", beta: "β", gamma: "γ", Gamma: "Γ", delta: "δ", Delta: "Δ", epsilon: "ϵ", varepsilon: "ε", zeta: "ζ", eta: "η",
  theta: "θ", Theta: "Θ", kappa: "κ", lambda: "λ", Lambda: "Λ", mu: "μ", nu: "ν", xi: "ξ", Xi: "Ξ", pi: "π", Pi: "Π", rho: "ρ", sigma: "σ", Sigma: "Σ",
  tau: "τ", phi: "ϕ", varphi: "φ", Phi: "Φ", chi: "χ", psi: "ψ", Psi: "Ψ", omega: "ω", Omega: "Ω", ell: "ℓ", hbar: "ℏ", partial: "∂", nabla: "∇",
  infty: "∞", int: "∫", iint: "∬", oint: "∮", sum: "∑", prod: "∏", times: "×", cdot: "⋅", div: "÷", pm: "±", mp: "∓", circ: "∘", ast: "∗", star: "⋆",
  le: "≤", leq: "≤", ge: "≥", geq: "≥", lt: "<", gt: ">", ll: "≪", gg: "≫", ne: "≠", neq: "≠", approx: "≈", sim: "∼", simeq: "≃", equiv: "≡", propto: "∝",
  to: "→", rightarrow: "→", leftarrow: "←", Rightarrow: "⇒", Leftrightarrow: "⇔", implies: "⇒", iff: "⇔", mapsto: "↦", in: "∈", notin: "∉", subset: "⊂",
  subseteq: "⊆", cup: "∪", cap: "∩", emptyset: "∅", forall: "∀", exists: "∃", ldots: "…", dots: "…", cdots: "⋯", langle: "⟨", rangle: "⟩", lvert: "|",
  rvert: "|", vert: "|", mid: "|", lVert: "‖", rVert: "‖", Vert: "‖", lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉", prime: "′", degree: "°",
  setminus: "∖", perp: "⊥", parallel: "∥", angle: "∠", land: "∧", lor: "∨", neg: "¬", oplus: "⊕", otimes: "⊗", therefore: "∴", quad: "  ", qquad: "    ", big: "", Big: "", bigl: "", bigr: "", Bigl: "", Bigr: "", displaystyle: "", limits: "" }
const ACCENTS = { vec: "\u20d7", hat: "\u0302", bar: "\u0304", overline: "\u0304", tilde: "\u0303", dot: "\u0307", ddot: "\u0308" }
const TEXT = { text: { style: "plain" }, textrm: { style: "plain" }, textbf: { style: "bold" } }
const STYLES = { mathrm: { style: "plain" }, operatorname: { style: "plain" }, mathbf: { style: "bold" }, boldsymbol: { style: "boldItalic" }, mathit: { style: "italic" },
  mathcal: { script: "script" }, mathscr: { script: "script" }, mathbb: { script: "doubleStruck" }, mathfrak: { script: "fraktur" }, mathsf: { script: "sansSerif" }, mathtt: { script: "monospace" } }
const FUNCTIONS = /^(min|max|inf|sup|lim|log|ln|exp|sin|cos|tan|arcsin|arccos|arctan|sinh|cosh|tanh|det|arg)$/

function equation(tex) { // LaTeX between dollar signs, as a Word equation
  const fail = (what) => { throw new Error("Math not understood, write it another way: " + what + " in $" + tex + "$") }
  const tokens = tex.match(/\\[a-zA-Z]+|\\[^]|\d+(?:\.\d+)?|\s+|[^]/g) ?? []
  let i = 0, look = {} // look: the style of the group being read, such as \mathrm{ }
  const run = (text) => new MathRun({ text, ...look })
  const space = () => { while (/^\s+$/.test(tokens[i] ?? "")) i++ }
  const raw = () => { // the words of a \text{ } group, spaces kept
    space()
    if (tokens[i++] !== "{") return tokens[i - 1] ?? ""
    let out = ""
    for (let depth = 1; ; i++) {
      if (i >= tokens.length) fail("a missing }")
      if (tokens[i] === "{") depth++
      else if (tokens[i] === "}" && !--depth) { i++; return out }
      else out += /^\\[a-zA-Z]/.test(tokens[i]) ? SYMBOLS[tokens[i].slice(1)] ?? fail(tokens[i]) : tokens[i].replace("\\", "")
    }
  }
  const delimiter = () => { space(); const d = tokens[i++] ?? ""; return d === "." ? "" : d === "\\|" ? "‖" : SYMBOLS[d.slice(1)] ?? d.replace("\\", "") }
  const argument = (digit) => { // \frac12 is one half: without { } only one digit belongs to it
    space()
    if (digit && /^\d./.test(tokens[i] ?? "")) tokens.splice(i, 1, tokens[i][0], tokens[i].slice(1))
    return i < tokens.length ? atom() : fail("a missing part")
  }
  function atom() { // one symbol, number, group or command
    const t = tokens[i++], name = t.slice(1)
    if (t === "{") return list("}")
    if (t === "-") return [run("−")]
    if (t === ",") return [run(",\u2009")] // without a space Word closes up lists of numbers
    if (t === "'") return [run("′")]
    if (!/^\\./.test(t)) return [run(t)]
    if (/^[cdt]?frac$/.test(name)) return [new MathFraction({ numerator: argument(true), denominator: argument(true) })]
    if (name === "sqrt") {
      space()
      const degree = tokens[i] === "[" ? (i++, list("]")) : undefined
      return [new MathRadical({ children: argument(true), degree })]
    }
    if (name === "left") { // brackets that grow with what they hold
      const open = delimiter(), children = list("\\right"), close = delimiter()
      const Brackets = { "()": MathRoundBrackets, "[]": MathSquareBrackets, "{}": MathCurlyBrackets }[open + close]
      return Brackets ? [new Brackets({ children })] : [new MathRun(open), ...children, new MathRun(close)]
    }
    if (TEXT[name]) return [new MathRun({ text: raw(), ...TEXT[name] })]
    if (STYLES[name]) {
      const outer = look
      look = STYLES[name]
      const children = argument()
      look = outer
      return children
    }
    if (ACCENTS[name]) return [new BuilderElement({ name: "m:acc", children: [
      new BuilderElement({ name: "m:accPr", children: [createMathAccentCharacter({ accent: ACCENTS[name] })] }), createMathBase({ children: argument() })] })]
    if (FUNCTIONS.test(name)) return [new MathRun({ text: name, style: "plain" })]
    if (name === "|") return [run("‖")]
    if (/^[,;: ]$/.test(name)) return [run("\u2009")]
    if (name === "!") return []
    if (/^[^a-zA-Z\\]$/.test(name)) return [run(name)]
    return SYMBOLS[name] === undefined ? fail(t) : SYMBOLS[name] ? [run(SYMBOLS[name])] : []
  }
  function list(end) {
    const out = []
    for (;;) {
      space()
      if (i >= tokens.length) { if (end) fail("a missing " + end); return out }
      if (tokens[i] === end) { i++; return out }
      if (tokens[i] === "}") fail("an extra }")
      const children = /^[_^]$/.test(tokens[i]) ? [] : atom()
      let subScript, superScript
      for (space(); /^[_^]$/.test(tokens[i] ?? ""); space()) tokens[i++] === "_" ? (subScript = argument()) : (superScript = argument())
      if (subScript && superScript) out.push(new MathSubSuperScript({ children, subScript, superScript }))
      else if (subScript) out.push(new MathSubScript({ children, subScript }))
      else if (superScript) out.push(new MathSuperScript({ children, superScript }))
      else out.push(...children)
    }
  }
  return new Equation({ children: list() })
}

function inline(text, style = {}) { // **bold**, *italic*, `code`, [text](url), $math$, backslash-escaped characters
  const out = []
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\$(?=\S)((?:\\.|[^$\\])+)(?<=\S)\$(?!\d)|\\([\\`*_{}\[\]()#+\-.!$%&|~<>])/g
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(new TextRun({ ...style, text: text.slice(last, m.index) }))
    if (m[1] !== undefined) out.push(...inline(m[1], { ...style, bold: true }))
    else if (m[2] !== undefined) out.push(...inline(m[2], { ...style, italics: true }))
    else if (m[3] !== undefined) out.push(new TextRun({ ...style, text: m[3], font: "Consolas" }))
    else if (m[4] !== undefined) out.push(new ExternalHyperlink({ link: m[5], children: [new TextRun({ ...style, text: m[4], style: "Hyperlink" })] }))
    else if (m[6] !== undefined) out.push(equation(m[6]))
    else out.push(new TextRun({ ...style, text: m[7] }))
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(new TextRun({ ...style, text: text.slice(last) }))
  return out
}

const PARTS = /(\x60[^\x60]+\x60)|(\$(?=\S)(?:\\.|[^$\\])+(?<=\S)\$(?!\d))|\\[^]/g // code, math, or an escaped character
const split = (line) => line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/)
  .map((c) => c.trim().replace(PARTS, (part, code, math) => code?.replace(/\\\|/g, "|") ?? math ?? (part === "\\|" ? "|" : part))) // \| is a norm in math, a plain | elsewhere
function cells(line, count) { // a | inside math or code is no cell border when the row otherwise has too many cells
  const plain = split(line)
  if (plain.length === count) return plain
  return split(line.replace(PARTS, (part, code, math) => code || math ? part.replace(/(?<!\\)\|/g, "\u0001") : part)).map((c) => c.replace(/\u0001/g, "|"))
}
const rule = { style: BorderStyle.SINGLE, size: 4, color: "999999" }
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }

function columnWidths(rows) { // each column at least as wide as its longest word, the rest of the page shared by content
  const plain = rows.map((r) => r.map((c) => c.replace(/\]\([^)]*\)/g, "").replace(/\\[a-zA-Z]+/g, "x").replace(/[$*{}\\_^\x60[\]]/g, "")))
  const least = rows[0].map((_, j) => 3 + Math.min(40, Math.max(...plain.flatMap((r) => (r[j] ?? "").split(/\s+/).map((w) => w.length)))))
  const wanted = rows[0].map((_, j) => Math.max(least[j], 3 + Math.min(50, Math.max(...plain.map((r) => (r[j] ?? "").length)))))
  const sum = (a) => a.reduce((x, y) => x + y, 0)
  const free = LINE - sum(least), extra = sum(wanted) - sum(least)
  const chars = sum(wanted) <= LINE ? wanted : free > 0 ? least.map((w, j) => w + free * (wanted[j] - w) / extra) : least.map((w) => w * LINE / sum(least))
  return chars.map((w) => Math.round(w / LINE * PAGE_WIDTH))
}

function table(rows) { // header row bold; a thin line under every row, none at the sides
  const widths = columnWidths(rows)
  return new Table({
    width: { size: widths.reduce((x, y) => x + y, 0), type: WidthType.DXA },
    columnWidths: widths,
    margins: { top: 40, bottom: 40, left: 80, right: 80, marginUnitType: WidthType.DXA },
    borders: { top: rule, bottom: rule, left: none, right: none, insideHorizontal: rule, insideVertical: none },
    rows: rows.map((r, i) => new TableRow({
      cantSplit: true,
      tableHeader: i === 0,
      children: widths.map((width, j) => new TableCell({
        width: { size: width, type: WidthType.DXA },
        children: [new Paragraph({ children: inline(r[j] ?? "", i === 0 ? { bold: true } : {}) })],
      })),
    })),
  })
}

function convert(markdown, folder) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n")
  const body = []
  let tables = 0, figures = 0, listId = 0
  const starts = [] // each numbered list starts at its first item's number
  const caption = (label, n, text) => new Paragraph({ keepNext: label === "Table", children: [new TextRun({ text: `${label} ${n}. `, bold: true }), ...inline(text)], spacing: { after: 200 } })
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) continue
    const heading = line.match(/^(#{1,4})\s+(.*)$/)
    if (heading) {
      const level = [HeadingLevel.TITLE, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][heading[1].length - 1]
      body.push(new Paragraph({ heading: level, keepNext: true, spacing: { before: 240, after: 80 }, children: inline(heading[2]) }))
      continue
    }
    if (/^```/.test(line)) {
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++)
        body.push(new Paragraph({ children: [new TextRun({ text: lines[i], font: "Consolas", size: 18 })], spacing: { after: 0 } }))
      continue
    }
    const image = line.match(/^!\[([^\]]*)\]\((?:<([^>]+)>|([^)\s]+))\)\s*$/)
    if (!image && /^!\[/.test(line)) throw new Error(`Figure line not understood (write ![caption](deliverable/file.png)): ${line.trim()}`)
    if (image) {
      const path = image[2] ?? image[3]
      const file = resolve(folder, path)
      const root = realpathSync(folder)
      if (!existsSync(file) || !(realpathSync(file) + sep).startsWith(root + sep)) throw new Error(`Figure not found inside the run folder: ${path}`)
      const data = readFileSync(file)
      const size = imageSize(data)
      if (!size) throw new Error(`Figure is not a PNG or JPEG: ${path}`)
      const scale = Math.min(1, MAX_WIDTH_PX / size.w)
      body.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true,
        children: [new ImageRun({ type: size.type, data, transformation: { width: Math.round(size.w * scale), height: Math.round(size.h * scale) } })] }))
      body.push(caption("Figure", ++figures, image[1]))
      continue
    }
    if (/^\s*\|/.test(line)) {
      const rows = []
      const header = i, count = split(lines[i + 1] ?? "").length // the line under the header has one cell per column
      for (; i < lines.length && /^\s*\|/.test(lines[i]); i++) {
        const row = cells(lines[i], count)
        if (i === header + 1 && row.every((c) => /^:?-+:?$/.test(c))) continue // the delimiter row, only right under the header
        if (rows.length && row.length !== rows[0].length) throw new Error(`Table row has ${row.length} cells, the header has ${rows[0].length}: ${lines[i].trim()}`)
        rows.push(row)
      }
      let j = i
      while (j < lines.length && !lines[j].trim()) j++
      const cap = lines[j]?.match(/^Table:\s*(.*)$/)
      if (cap) { body.push(caption("Table", ++tables, cap[1])); i = j } else i--
      body.push(table(rows))
      body.push(new Paragraph({ children: [] }))
      continue
    }
    const tableCap = line.match(/^Table:\s*(.*)$/) // a caption written above its table
    if (tableCap) { body.push(caption("Table", ++tables, tableCap[1])); continue }
    const item = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/)
    if (item) {
      const numbered = /\d/.test(item[2])
      const ref = numbered ? `numbers${++listId}` : "bullets"
      if (numbered) starts.push(parseInt(item[2], 10))
      let last = null
      for (; i < lines.length; i++) {
        const m = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/)
        if (m && /\d/.test(m[2]) === numbered) {
          last = { level: Math.min(2, Math.floor(m[1].length / 2)), text: m[3] }
          body.push(last)
          continue
        }
        if (!m && last && /^\s+\S/.test(lines[i])) { last.text += " " + lines[i].trim(); continue } // an indented continuation line
        let k = i
        while (k < lines.length && !lines[k].trim()) k++
        const next = lines[k]?.match(/^(\s*)([-*+]|\d+[.)])\s+/)
        if (k > i && next && /\d/.test(next[2]) === numbered) { i = k - 1; continue } // blank lines inside one list
        i--
        break
      }
      for (let k = body.length - 1; k >= 0 && !(body[k] instanceof Paragraph || body[k] instanceof Table); k--)
        body[k] = new Paragraph({ numbering: { reference: ref, level: body[k].level }, spacing: { after: k === body.length - 1 ? 160 : 0 }, children: inline(body[k].text) })
      continue
    }
    const para = [line.trim()]
    while (i + 1 < lines.length && lines[i + 1].trim() && !/^(#|```|!\[|\s*\||\s*([-*+]|\d+[.)])\s|Table:)/.test(lines[i + 1])) para.push(lines[++i].trim())
    body.push(new Paragraph({ children: inline(para.join(" ")), spacing: { after: 160 } }))
  }
  const level = (format, text, n, start = 1) => ({ level: n, format, text, start, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360 * (n + 1), hanging: 260 } } } })
  return new Document({
    compatibility: { version: 15 },
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    numbering: { config: [
      { reference: "bullets", levels: [0, 1, 2].map((n) => level(LevelFormat.BULLET, "•", n)) },
      ...Array.from({ length: listId }, (_, k) => ({ reference: `numbers${k + 1}`, levels: [0, 1, 2].map((n) => level(LevelFormat.DECIMAL, `%${n + 1}.`, n, n === 0 ? starts[k] : 1)) })),
    ] },
    sections: [{ properties: { page: { size: { width: 12240, height: 15840 } } }, children: body }],
  })
}

export default {
  id: "studio.report-docx",
  async setup(ctx) {
    const team = ctx.location?.directory ?? process.cwd()
    await ctx.tool.transform((t) => t.add({
      name: "make_report_docx",
      description: "Turns a run's report.md into report.docx in the same folder, figures inside. Give the run folder, e.g. runs/run_3.",
      options: { codemode: false },
      input: schema({ type: "object", properties: { run_folder: { type: "string", description: "The run folder, e.g. runs/run_3" } }, required: ["run_folder"], additionalProperties: false }),
      output: schema({ type: "string" }),
      execute: async ({ run_folder }) => {
        const folder = resolve(team, run_folder)
        const rel = existsSync(folder) ? relative(realpathSync(team), realpathSync(folder)) : ".."
        if (!/^runs[\\/]run_\d+$/.test(rel)) throw new Error("Give an existing run folder of this team, such as runs/run_3.")
        const source = join(folder, "report.md")
        if (!existsSync(source)) throw new Error(`No report.md in ${run_folder}.`)
        const doc = convert(readFileSync(source, "utf8"), folder)
        writeFileSync(join(folder, "report.docx"), await Packer.toBuffer(doc))
        return { output: `Wrote ${join(run_folder, "report.docx")}.` }
      },
    }))
  },
}

