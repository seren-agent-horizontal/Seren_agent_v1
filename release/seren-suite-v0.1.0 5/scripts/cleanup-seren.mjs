import fs from 'node:fs/promises'
import path from 'node:path'

const serenHome = process.argv[2]

if (!serenHome) {
  console.error('Usage: node cleanup-seren.mjs <serenHome>')
  process.exit(1)
}

const targetPath = path.join(serenHome, '.seren.json')

let existing = {}
try {
  existing = JSON.parse(await fs.readFile(targetPath, 'utf8'))
} catch {
  process.exit(0)
}

if (existing && typeof existing === 'object' && existing.mcpServers) {
  delete existing.mcpServers['new-seren-wiki-mcp']
}

await fs.writeFile(targetPath, `${JSON.stringify(existing, null, 2)}\n`, 'utf8')
console.log(`Removed new-seren-wiki-mcp from ${targetPath}`)
