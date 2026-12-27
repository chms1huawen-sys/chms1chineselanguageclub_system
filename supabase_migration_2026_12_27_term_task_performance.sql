begin;

create or replace function public.club_term_task_performance(p_year integer, p_half integer)
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not exists(select 1 from public.users where id=auth.uid() and is_active)
    or public.current_user_has_permission('can_manage_handover') is not true
    or public.finance_access('view') is not true then
    raise exception 'REPORT_FORBIDDEN';
  end if;
  if public.current_user_has_permission('can_manage_accounts') is not true then
    return null;
  end if;
  if p_year is null or p_year not between 2000 and 2100 or p_half is null or p_half not in (0,1,2) then
    raise exception 'REPORT_PERIOD_INVALID';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('key',g.id||':'||scope.name,'session',g.session,'scope',scope.name,'members',(
      select coalesce(jsonb_agg(jsonb_build_object('name',members.name,'tasks',members.tasks) order by members.name,members.id),'[]')
      from (
        select u.id,u.name,jsonb_agg(jsonb_build_object('status',r.status,'due_date',r.due_date,'completed_at',r.completed_at)) tasks
        from public.task_performance_records(g.id,scope.name) r
        join public.users u on u.id=any(r.assigned_to)
        group by u.id,u.name
      ) members
    )) order by g.session,g.created_at,g.id,scope.position)
    from public.teams g
    cross join (values ('members',1),('executive',2)) scope(name,position)
    where g.type='board' and g.session in (p_year||'-H1',p_year||'-H2')
      and (p_half=0 or g.session=p_year||'-H'||p_half)
  ),'[]');
end $$;
revoke all on function public.club_term_task_performance(integer,integer) from public,anon;
grant execute on function public.club_term_task_performance(integer,integer) to authenticated;
notify pgrst,'reload schema';
commit;
