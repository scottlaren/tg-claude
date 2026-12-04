import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { knownApps } from './apps-known.ts'
import { claudeMcpServers, machineName } from './config.ts'
import { knownMcpServers } from './mcp-known.ts'

// Where the user's projects usually live; the first that exists becomes the workspace zone
const ZONE_GUESSES = ['Desktop/code', 'code', 'Projects', 'Developer', 'dev']

export const claudeMcpNames = (home = homedir()) => Object.keys(claudeMcpServers(home))

// A first agent.config.json for this computer; pairing fills in deviceId and deviceKey
export function defaultConfig({ os, serverUrl, zone, name, home = homedir() }: {
  os: 'windows' | 'macos' | 'linux', serverUrl: string, zone?: string, name?: string, home?: string,
}) {
  const zonePath = zone ?? ZONE_GUESSES.map(z => join(home, z)).find(p => existsSync(p))
  const mcp = [...Object.keys(knownMcpServers(os, home)), ...claudeMcpNames(home)]
  const apps = knownApps(os, mcp)
  return {
    serverUrl,
    deviceName: name ?? machineName(),
    zones: zonePath ? [{ path: zonePath, exclude: [] }] : [],
    // Readable from every project, never writable: files the user downloads land here
    shared: existsSync(join(home, 'Downloads')) ? ['~/Downloads'] : [],
    projects: [],
    // What this computer has (Claude Code's list, if there is one) goes into agent.mcp.json; entries below only adjust them
    mcpFromClaude: true,
    mcpServers: Object.fromEntries(mcp.filter(n => /roblox/i.test(n)).map(n => [n, { perTopic: true }])),
    apps,
  }
}
