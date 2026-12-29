import * as crypto from 'crypto'
import * as fs from 'fs'
import * as core from '@actions/core'

// Parses `sha256sum` style output: `<64 hex chars>  <file name>`, where binary
// mode marks the name with a leading `*`.
export function parseChecksums(text: string): Map<string, string> {
  const checksums = new Map<string, string>()
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([0-9a-fA-F]{64})\s+\*?(.+?)\s*$/)
    if (match) {
      checksums.set(match[2], match[1].toLowerCase())
    }
  }
  return checksums
}

export async function sha256File(file: string): Promise<string> {
  const hash = crypto.createHash('sha256')
  for await (const chunk of fs.createReadStream(file)) {
    hash.update(chunk)
  }
  return hash.digest('hex')
}

// Fails when the digest differs. A missing entry is only logged, since the
// upstream release may not publish a checksum for every asset.
export async function verifyChecksum(
  file: string,
  name: string,
  checksumsText: string
): Promise<void> {
  const expected = parseChecksums(checksumsText).get(name)
  if (!expected) {
    core.warning(`No checksum found for ${name}, skipping verification`)
    return
  }
  const actual = await sha256File(file)
  if (actual !== expected) {
    throw new Error(
      `Checksum mismatch for ${name}: expected ${expected}, got ${actual}`
    )
  }
  core.info(`Verified checksum of ${name}`)
}
