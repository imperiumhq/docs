import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const problems = []

function meta(src, file) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/)
  if (!m) {
    problems.push(`${file}: missing the --- block at the top`)
    return [{}, src]
  }
  const data = {}
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':')
    if (i < 0) continue
    const v = line.slice(i + 1).trim()
    data[line.slice(0, i).trim()] = v.startsWith('"') ? JSON.parse(v) : v
  }
  return [data, src.slice(m[0].length)]
}

function parse(slug) {
  const file = `pages/${slug}.md`
  const [data, body] = meta(readFileSync(join(root, file), 'utf8'), file)
  if (!data.title) problems.push(`${file}: needs a title`)
  if (!data.lede) problems.push(`${file}: needs a lede`)
  const sections = []
  const lines = body.split('\n')
  let s
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const h = line.match(/^## (.+?)(?: \{#([a-z0-9-]+)\})?$/)
    if (h) {
      const id = h[2] ?? h[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      if (sections.some((x) => x.id === id)) problems.push(`${file}: two sections are called #${id}`)
      sections.push((s = { id, title: h[1], body: [] }))
      continue
    }
    if (!line.trim()) continue
    if (!s) {
      problems.push(`${file}:${i + 1}: text before the first ## heading`)
      continue
    }
    if (line.startsWith('```')) {
      const label = line.match(/title="([^"]*)"/)?.[1]
      const code = []
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i])
      if (i >= lines.length) problems.push(`${file}: a code block is never closed`)
      s.body.push(label ? { code: code.join('\n'), label } : { code: code.join('\n') })
      continue
    }
    const kind = /^- /.test(line) ? 'list' : /^\d+\. /.test(line) ? 'steps' : null
    if (kind) {
      const items = []
      while (i < lines.length && (kind === 'list' ? /^- /.test(lines[i]) : /^\d+\. /.test(lines[i]))) items.push(lines[i++].replace(/^(- |\d+\. )/, ''))
      i--
      s.body.push({ [kind]: items })
      continue
    }
    const p = [line]
    while (i + 1 < lines.length && lines[i + 1].trim() && !/^(#|```|- |\d+\. )/.test(lines[i + 1])) p.push(lines[++i])
    s.body.push({ p: p.join(' ') })
  }
  return { slug: slug === 'index' ? '' : slug, title: data.title, lede: data.lede, sections }
}

const nav = JSON.parse(readFileSync(join(root, 'nav.json'), 'utf8'))
const listed = new Set(nav.flatMap((g) => g.pages))
for (const f of readdirSync(join(root, 'pages'))) {
  if (f.endsWith('.md') && !listed.has(f.slice(0, -3))) problems.push(`pages/${f}: not listed in nav.json`)
}
const groups = nav.map((g) => ({
  title: g.title,
  pages: g.pages.filter((slug) => existsSync(join(root, 'pages', `${slug}.md`)) || !problems.push(`nav.json: pages/${slug}.md does not exist`)).map(parse),
}))

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
const out = process.argv[2]
if (out) writeFileSync(out, JSON.stringify(groups) + '\n')
console.log(`${groups.reduce((n, g) => n + g.pages.length, 0)} pages ok`)
