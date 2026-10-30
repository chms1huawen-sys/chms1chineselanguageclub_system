-- Reset explicit overrides only when an existing account changes role.
begin;
create or replace function public.reset_permissions_on_role_change()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.role is distinct from old.role then
    new.can_manage_accounts := false;
    new.can_manage_executive := false;
    new.can_create_tasks := false;
    new.can_manage_announcements := false;
    new.can_manage_calendar := false;
    new.can_view_leave_records := false;
    new.can_manage_handover := false;
    new.can_manage_inventory := false;
    new.can_approve_inventory := false;
    new.can_manage_finance := false;
    new.can_approve_finance := false;
    new.can_manage_blog := null;
  end if;
  return new;
end;
$$;
revoke all on function public.reset_permissions_on_role_change() from public, anon, authenticated;
drop trigger if exists zz_reset_permissions_on_role_change on public.users;
create trigger zz_reset_permissions_on_role_change before update on public.users
for each row execute function public.reset_permissions_on_role_change();
notify pgrst, 'reload schema';
commit;
