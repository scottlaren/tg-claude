import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { knownMcpServers } from '../src/mcp-known.ts'

test('Roblox Studio\'s own server is found on a Mac inside the app, and on Windows by its mcp.bat', () => {
  const home = mkdtempSync(join(tmpdir(), 'tgcv-home-'))
  const apps = mkdtempSync(join(tmpdir(), 'tgcv-apps-'))
  assert.equal(knownMcpServers('macos', home, apps).Roblox_Studio, undefined)
  const bin = join(apps, 'RobloxStudio.app', 'Contents', 'MacOS')
  mkdirSync(bin, { recursive: true })
  writeFileSync(join(bin, 'StudioMCP'), '')
  assert.deepEqual(knownMcpServers('macos', home, apps).Roblox_Studio, { command: join(bin, 'StudioMCP'), perTopic: true })
  assert.equal(knownMcpServers('windows', home, apps).Roblox_Studio, undefined, 'a Mac app means nothing on Windows')
  mkdirSync(join(home, 'AppData', 'Local', 'Roblox'), { recursive: true })
  writeFileSync(join(home, 'AppData', 'Local', 'Roblox', 'mcp.bat'), '')
  assert.equal(knownMcpServers('windows', home, apps).Roblox_Studio?.command, 'cmd.exe')
})
