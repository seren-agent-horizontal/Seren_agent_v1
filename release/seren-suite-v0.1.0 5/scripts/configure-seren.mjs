import fs from 'node:fs/promises'
import path from 'node:path'

const installRoot = process.argv[2]
const serenHome = process.argv[3]

if (!installRoot || !serenHome) {
  console.error('Usage: node configure-seren.mjs <installRoot> <serenHome>')
  process.exit(1)
}

const templatePath = path.join(installRoot, 'config', 'seren.user.template.json')
const targetPath = path.join(serenHome, '.seren.json')

await fs.mkdir(serenHome, { recursive: true })

let existing = {}
try {
  existing = JSON.parse(await fs.readFile(targetPath, 'utf8'))
} catch {
  existing = {}
}

const templateRaw = await fs.readFile(templatePath, 'utf8')
const normalizedInstallRoot = installRoot.replace(/\\/g, '/')
const template = JSON.parse(
  templateRaw.replaceAll('__INSTALL_ROOT__', normalizedInstallRoot),
)

const merged = {
  ...existing,
  mcpServers: {
    ...(existing.mcpServers ?? {}),
    ...(template.mcpServers ?? {}),
  },
}

await fs.writeFile(targetPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8')
console.log(`Updated ${targetPath}`)
