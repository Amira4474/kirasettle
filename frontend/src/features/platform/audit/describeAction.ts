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
  'platform_admin.created': 'Added platform admin',
  'platform_admin.updated': 'Edited platform admin',
  'platform_admin.deactivated': 'Deactivated platform admin',
  'platform_admin.reactivated': 'Reactivated platform admin',
  'platform_admin.password_reset': 'Reset password of platform admin',
}

export function describeAction(entry: AuditLogEntry): string {
  const label = actionLabels[entry.action] ?? entry.action
  // Platform admin changes name who was affected (kept in meta when it happened).
  const subject = entry.action.startsWith('platform_admin.') && typeof entry.meta?.name === 'string' ? entry.meta.name : null

  return subject ? `${label} ${subject}` : label
}

export function actorName(entry: AuditLogEntry): string {
  return entry.admin?.name ?? 'System (command line)'
}
