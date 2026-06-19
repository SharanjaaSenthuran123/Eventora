/** Human-readable labels for audit log entries */
export function formatAuditAction(log) {
  if (log.metadata?.summary) return log.metadata.summary;

  const labels = {
    USER_ROLE_CHANGED: `Changed user role (${log.metadata?.from || '?'} → ${log.metadata?.to || '?'})`,
    EVENT_FEATURED_TOGGLED: log.metadata?.featured ? 'Featured event on homepage' : 'Removed event from homepage featured list',
    EVENT_DELETED: 'Deleted event from platform',
    EVENT_PUBLISHED: 'Published event to catalog',
    EVENT_CAPACITY_UPDATED: `Updated event capacity (${log.metadata?.from || '?'} → ${log.metadata?.to || '?'})`,
    USER_STATUS_CHANGED: `Changed user status (${log.metadata?.from || '?'} → ${log.metadata?.to || '?'})`,
    SETTINGS_UPDATED: 'Updated platform settings',
  };

  return labels[log.action] || log.action.replace(/_/g, ' ').toLowerCase();
}
