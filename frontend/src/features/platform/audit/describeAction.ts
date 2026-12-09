import type { AuditLogEntry } from '../types'

/** Human wording for audit actions. Unknown actions fall back to the raw name. */
const actionLabels: Record<string, string> = {
  'auth.login': 'Signed in',
  'auth.logout': 'Signed out',
  'auth.password_changed': 'Changed their password',
  'tenant.created': 'Created shop',
  'tenant.provisioning_failed': 'Shop setup failed',
  'tenant.suspended': 'Suspended shop',
  'tenant.activated': 'Reactivated shop',
  'tenant.deleted': 'Deleted shop',
  'migrations.run': 'Ran tenant migrations',
}

export function describeAction(entry: AuditLogEntry): string {
  return actionLabels[entry.action] ?? entry.action
}

export function actorName(entry: AuditLogEntry): string {
  return entry.admin?.name ?? 'System (command line)'
}
