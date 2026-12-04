import { resolveExe, type AppConfig } from './apps.ts'

// Desktop apps with an MCP server we know how to drive. Looked for where they are installed at every start, so an app
// installed later, or one this list learns of with an update, shows up by itself; the config's own entries win
export const APP_PRESETS: Record<'windows' | 'macos', Record<string, AppConfig>> = {
  windows: {
    'after-effects': {
      name: 'After Effects', exe: 'C:\\Program Files\\Adobe\\Adobe After Effects *\\Support Files\\AfterFX.exe', process: 'AfterFX.exe',
      mcp: 'after-effects', ready: { tool: 'check-bridge', expect: '"bridgeResponding": true' }, startTimeoutSec: 240,
    },
    blender: {
      name: 'Blender', exe: 'C:\\Program Files\\Blender Foundation\\Blender *\\blender.exe', process: 'blender.exe',
      mcp: 'blender', ready: { tool: 'get_objects_summary' }, startTimeoutSec: 120,
    },
    // Installed for all users under either Program Files, a new version folder on every update: the newest wins.
    // Ready once its server lists an open Studio
    'roblox-studio': {
      name: 'Roblox Studio', exe: 'C:\\Program Files*\\Roblox\\Versions\\*\\RobloxStudioBeta.exe', process: 'RobloxStudioBeta.exe',
      mcp: 'Roblox_Studio', ready: { tool: 'list_roblox_studios', expect: '"id"' }, startTimeoutSec: 180,
    },
  },
  macos: {
    'after-effects': {
      name: 'After Effects', exe: '/Applications/Adobe After Effects */Adobe After Effects *.app', process: 'After Effects',
      mcp: 'after-effects', ready: { tool: 'check-bridge', expect: '"bridgeResponding": true' }, startTimeoutSec: 240,
    },
    blender: {
      name: 'Blender', exe: '/Applications/Blender.app', process: 'Blender',
      mcp: 'blender', ready: { tool: 'get_objects_summary' }, startTimeoutSec: 120,
    },
    'roblox-studio': {
      name: 'Roblox Studio', exe: '/Applications/RobloxStudio.app', process: 'RobloxStudio',
      mcp: 'Roblox_Studio', ready: { tool: 'list_roblox_studios', expect: '"id"' }, startTimeoutSec: 180,
    },
  },
}

// The presets installed here whose MCP server this computer has
export function knownApps(os: 'windows' | 'macos' | 'linux', mcp: string[], resolve = resolveExe): Record<string, AppConfig> {
  if (os === 'linux') return {}
  return Object.fromEntries(Object.entries(APP_PRESETS[os]).filter(([, a]) => resolve(a.exe) && (!a.mcp || mcp.includes(a.mcp))))
}
