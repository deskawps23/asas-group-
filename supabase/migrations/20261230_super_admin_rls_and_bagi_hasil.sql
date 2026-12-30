-- Kebijakan RLS & Pembatasan Bagi Hasil untuk asas-group-data
-- Super Admin: deskawiyatapraja@gmail.com / role SUPER_ADMIN
-- Akses data bagi hasil: hanya SUPER_ADMIN dan CFO / DIREKTUR_KEUANGAN

create or replace function public.is_asas_super_admin()
returns boolean
language sql
stable
as $$
  select
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'deskawiyatapraja@gmail.com'
    or upper(coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')) = 'SUPER_ADMIN'
    or upper(coalesce(auth.jwt() -> 'user_metadata' ->> 'role', '')) = 'SUPER_ADMIN';
$$;

create or replace function public.can_read_bagi_hasil()
returns boolean
language sql
stable
as $$
  select
    public.is_asas_super_admin()
    or upper(coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')) in ('CFO', 'DIREKTUR_KEUANGAN')
    or upper(coalesce(auth.jwt() -> 'user_metadata' ->> 'role', '')) in ('CFO', 'DIREKTUR_KEUANGAN');
$$;

do $$
declare
  t text;
  share_tables text[] := array['bagi_hasil', 'revenue_share', 'porsi_bagi_hasil'];
  report_tables text[] := array['nexus_cycle_reports', 'cycle_reports', 'reports', 'hub_admins', 'role_approvals'];
begin
  -- Terapkan kebijakan ketat khusus tabel bagi hasil (baca hanya SUPER_ADMIN & CFO; tulis hanya SUPER_ADMIN)
  foreach t in array share_tables loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('drop policy if exists "bagi_hasil_select_super_admin_cfo" on public.%I', t);
      execute format('drop policy if exists "bagi_hasil_insert_super_admin" on public.%I', t);
      execute format('drop policy if exists "bagi_hasil_update_super_admin" on public.%I', t);
      execute format('drop policy if exists "bagi_hasil_delete_super_admin" on public.%I', t);

      execute format(
        'create policy "bagi_hasil_select_super_admin_cfo" on public.%I for select to authenticated using (public.can_read_bagi_hasil())',
        t
      );
      execute format(
        'create policy "bagi_hasil_insert_super_admin" on public.%I for insert to authenticated with check (public.is_asas_super_admin())',
        t
      );
      execute format(
        'create policy "bagi_hasil_update_super_admin" on public.%I for update to authenticated using (public.is_asas_super_admin()) with check (public.is_asas_super_admin())',
        t
      );
      execute format(
        'create policy "bagi_hasil_delete_super_admin" on public.%I for delete to authenticated using (public.is_asas_super_admin())',
        t
      );
    end if;
  end loop;

  -- Terapkan kendali approval & pengelolaan pada tabel operasional/laporan/admin/approval
  foreach t in array report_tables loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('drop policy if exists "super_admin_all_access" on public.%I', t);
      execute format(
        'create policy "super_admin_all_access" on public.%I for all to authenticated using (public.is_asas_super_admin()) with check (public.is_asas_super_admin())',
        t
      );
    end if;
  end loop;
end $$;
