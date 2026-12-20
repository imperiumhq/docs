import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const problems = []
const used = new Set()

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

function inline(text, where) {
  const bare = text.replace(/`[^`]*`/g, '')
  if ((text.match(/`/g) ?? []).length % 2) problems.push(`${where}: a \` is never closed`)
  if ((bare.match(/\*\*/g) ?? []).length % 2) problems.push(`${where}: a ** is never closed`)
  for (const [, href] of bare.matchAll(/\]\(([^)]*)\)/g)) {
    if (!/^(https:\/\/|\/docs(\/|$)|#)/.test(href)) problems.push(`${where}: links start with https://, /docs or #, not ${href}`)
  }
  return text
}

function parse(slug) {
  const file = `pages/${slug}.md`
  const src = readFileSync(join(root, file), 'utf8')
  const [data, body] = meta(src, file)
  const off = src.slice(0, src.length - body.length).split('\n').length - 1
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
      problems.push(`${file}:${i + 1 + off}: text before the first ## heading`)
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
    const img = line.match(/^!\[([^\]]*)\]\(\.\.\/images\/([a-z0-9-]+\.(?:webp|png|jpg|svg))(?: "([^"]*)")?\)$/)
    if (line.startsWith('![')) {
      if (!img) {
        problems.push(`${file}:${i + 1 + off}: images look like ![What it shows](../images/name.webp "Optional caption")`)
        continue
      }
      const [, alt, name, caption] = img
      if (!alt) problems.push(`${file}:${i + 1 + off}: describe the image between the [ ]`)
      if (!existsSync(join(root, 'images', name))) problems.push(`${file}:${i + 1 + off}: images/${name} does not exist`)
      const dark = name.replace(/\.(\w+)$/, '.dark.$1')
      used.add(name)
      const block = { img: name, alt }
      if (existsSync(join(root, 'images', dark))) {
        block.dark = dark
        used.add(dark)
      }
      if (caption) block.caption = caption
      s.body.push(block)
      continue
    }
    const kind = /^- /.test(line) ? 'list' : /^\d+\. /.test(line) ? 'steps' : null
    if (kind) {
      const items = []
      while (i < lines.length && (kind === 'list' ? /^- /.test(lines[i]) : /^\d+\. /.test(lines[i]))) items.push(inline(lines[i].replace(/^(- |\d+\. )/, ''), `${file}:${++i + off}`))
      i--
      s.body.push({ [kind]: items })
      continue
    }
    const p = [line]
    while (i + 1 < lines.length && lines[i + 1].trim() && !/^(#|```|- |\d+\. |!\[)/.test(lines[i + 1])) p.push(lines[++i])
    s.body.push({ p: inline(p.join(' '), `${file}:${i + 1 + off}`) })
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

for (const f of readdirSync(join(root, 'images'))) {
  if (!f.includes('.dark.') && !used.has(f)) problems.push(`images/${f}: not used on any page`)
  if (f.includes('.dark.') && !existsSync(join(root, 'images', f.replace('.dark.', '.')))) problems.push(`images/${f}: has no light version`)
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
const out = process.argv[2]
if (out) writeFileSync(out, JSON.stringify(groups) + '\n')
const media = process.argv[3]
if (media) {
  mkdirSync(media, { recursive: true })
  for (const name of used) copyFileSync(join(root, 'images', name), join(media, name))
}
console.log(`${groups.reduce((n, g) => n + g.pages.length, 0)} pages ok`)
