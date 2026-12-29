import {afterAll, beforeAll, describe, expect, test} from '@jest/globals'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import {parseChecksums, sha256File, verifyChecksum} from '../src/checksum'
import {findChecksumsUrl} from '../src/dependencies'

// sha256 of the string "hello\n"
const helloSha =
  '5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03'

let dir: string
let file: string

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'checksum-'))
  file = path.join(dir, 'hello.txt')
  fs.writeFileSync(file, 'hello\n')
})

afterAll(() => {
  fs.rmSync(dir, {recursive: true, force: true})
})

describe('parseChecksums', () => {
  test('reads sha256sum output in text and binary mode', () => {
    const parsed = parseChecksums(
      `${helloSha}  a.tar.gz\n${helloSha.toUpperCase()} *b.zip\r\nnot a checksum\n`
    )
    expect(parsed.get('a.tar.gz')).toBe(helloSha)
    expect(parsed.get('b.zip')).toBe(helloSha)
    expect(parsed.size).toBe(2)
  })
})

describe('verifyChecksum', () => {
  test('accepts a matching digest', async () => {
    expect(await sha256File(file)).toBe(helloSha)
    await expect(
      verifyChecksum(file, 'hello.txt', `${helloSha}  hello.txt\n`)
    ).resolves.toBeUndefined()
  })

  test('rejects a mismatching digest', async () => {
    const bad = 'a'.repeat(64)
    await expect(
      verifyChecksum(file, 'hello.txt', `${bad}  hello.txt\n`)
    ).rejects.toThrow('Checksum mismatch')
  })

  test('skips a file with no entry instead of failing', async () => {
    await expect(
      verifyChecksum(file, 'hello.txt', `${helloSha}  other.txt\n`)
    ).resolves.toBeUndefined()
  })
})

describe('findChecksumsUrl', () => {
  test('returns the checksums.sha256 asset', () => {
    expect(
      findChecksumsUrl([
        {name: 'ffmpeg.zip', browser_download_url: 'https://x/ffmpeg.zip'},
        {name: 'checksums.sha256', browser_download_url: 'https://x/sums'}
      ])
    ).toBe('https://x/sums')
  })

  test('returns undefined when the release has none', () => {
    expect(
      findChecksumsUrl([{name: 'ffmpeg.zip', browser_download_url: 'u'}])
    ).toBeUndefined()
  })
})
