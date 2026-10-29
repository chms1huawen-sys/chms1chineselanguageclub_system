begin;

-- Leave submissions are records plus notifications, not an approval workflow.
-- Remove the historical manager-wide delete policy before granting owner-only deletion.
drop policy if exists "Leave managers can delete leave applications." on public.leave_applications;
drop policy if exists "Owners can delete their leave applications." on public.leave_applications;
drop policy if exists "Leave deletes require active original owner." on public.leave_applications;

create policy "Owners can delete their leave applications." on public.leave_applications
  for delete to authenticated using (user_id = auth.uid());

-- This restrictive policy remains in force even if a permissive policy is added later.
create policy "Leave deletes require active original owner." on public.leave_applications
  as restrictive for delete to authenticated
  using (
    user_id = auth.uid()
    and exists (
      select 1 from public.users
      where id = auth.uid() and is_active = true
    )
  );

notify pgrst, 'reload schema';
commit;
