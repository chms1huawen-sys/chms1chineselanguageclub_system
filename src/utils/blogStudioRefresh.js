export function shouldRefreshStudioOnReturn({ allowed, loading, dirty, editing, hidden, tab }) {
  // Native file pickers restore focus before their change event starts the upload.
  return allowed && !loading && !dirty && !editing && !hidden && tab !== 'settings'
}
