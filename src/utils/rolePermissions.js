import { PERMISSION_FIELDS } from './permissions.js'

export const defaultPermissionOverrides = () => Object.fromEntries(
  PERMISSION_FIELDS.map(field => [field, field === 'can_manage_blog' ? null : false])
)

export function changeMemberRole(profile, role) {
  if (profile.role === role) return profile
  return { ...profile, role, custom_role_label: '', ...defaultPermissionOverrides() }
}

export function permissionPayload(profile, originalRole = profile.role) {
  if (profile.role !== originalRole) return defaultPermissionOverrides()
  return Object.fromEntries(PERMISSION_FIELDS.map(field => [
    field, field === 'can_manage_blog' ? profile[field] ?? null : Boolean(profile[field]),
  ]))
}
