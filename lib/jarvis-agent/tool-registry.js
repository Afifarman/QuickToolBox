/**
 * Metadata-only catalog. These entries are discoverable but deliberately have
 * no executor. A future executor must use action-specific server authorization.
 */
const CATALOG = [
  { id: 'quicktoolbox.navigation', label: 'QuickToolBox page navigation', access: 'read_only', approval: 'per_action', status: 'existing_permission_gate' },
  { id: 'quicktoolbox.health', label: 'First-party route health checks', access: 'read_only', approval: 'none', status: 'planned' },
  { id: 'quicktoolbox.analytics', label: 'Consent-aware visitor and tool analytics', access: 'read_only', approval: 'consent_required', status: 'dependency_review' },
  { id: 'quicktoolbox.research', label: 'Public tool-demand research', access: 'read_only', approval: 'none', status: 'planned' },
  { id: 'quicktoolbox.code_change', label: 'Feature-branch code changes', access: 'write', approval: 'explicit_owner_approval', status: 'not_connected' },
  { id: 'quicktoolbox.delete', label: 'Destructive data actions', access: 'destructive', approval: 'explicit_owner_approval_and_confirmation', status: 'existing_scoped_gate' },
];

export function listJarvisCapabilities({ includePlanned = true } = {}) {
  return CATALOG
    .filter((item) => includePlanned || item.status !== 'planned')
    .map((item) => ({ ...item }));
}

export function getJarvisCapability(id) {
  const item = CATALOG.find((entry) => entry.id === id);
  return item ? { ...item } : null;
}
