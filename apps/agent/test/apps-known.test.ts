import { test } from 'node:test'
import assert from 'node:assert/strict'
import { knownApps } from '../src/apps-known.ts'

test('a known app is offered once it is installed and its MCP server is here: Roblox Studio too', () => {
  const all = () => 'found'
  assert.deepEqual(Object.keys(knownApps('windows', ['Roblox_Studio', 'blender'], all)).sort(), ['blender', 'roblox-studio'])
  assert.deepEqual(Object.keys(knownApps('windows', ['after-effects'], () => null)), [], 'not installed')
  const studio = knownApps('macos', ['Roblox_Studio'], all)['roblox-studio']
  assert.equal(studio.exe, '/Applications/RobloxStudio.app')
  assert.deepEqual(studio.ready, { tool: 'list_roblox_studios', expect: '"id"' })
  assert.equal(knownApps('windows', ['Roblox_Studio'], all)['roblox-studio'].exe, 'C:\\Program Files*\\Roblox\\Versions\\*\\RobloxStudioBeta.exe')
  assert.deepEqual(knownApps('linux', ['Roblox_Studio'], all), {})
})
