import { SYNC_DEFAULT_PORT, SYNC_DEFAULT_URL } from './sync-constants.js';

export const SYNC_ROLES = ['auto', 'client', 'server'];

/**
 * Resolve both the current on/off + role fields and v1.2's legacy syncMode.
 * New settings write syncEnabled + syncRole and clear syncMode to "off".
 */
export function resolveSyncPreferences({
  enabled,
  role,
  legacyMode,
  url,
  port,
} = {}) {
  const legacyRole = legacyMode === 'client' || legacyMode === 'server' ? legacyMode : null;
  const isEnabled = enabled === true || legacyRole !== null;
  let effectiveRole;
  if (enabled === true) {
    effectiveRole = SYNC_ROLES.includes(role) ? role : 'auto';
  } else if (legacyRole !== null) {
    effectiveRole = legacyRole;
  } else {
    effectiveRole = SYNC_ROLES.includes(role) ? role : 'auto';
  }
  return {
    enabled: isEnabled,
    role: effectiveRole,
    url: typeof url === 'string' && url ? url : SYNC_DEFAULT_URL,
    port: Number.isInteger(port) && port >= 1024 && port <= 65535 ? port : SYNC_DEFAULT_PORT,
  };
}
