-- Kör i Supabase SQL Editor. Testar säkerhetsreglerna med låtsasanvändare:
-- A (skapare), B (inbjuden) och C (främling). Allt rullas tillbaka.
-- Resultatet ska bli en rad: "ALLA RLS-TESTER OK". Annars står felet i rutan.
begin;
insert into auth.users (id, email, aud, role, instance_id) values
 ('11111111-1111-1111-1111-111111111111','a@t.se','authenticated','authenticated','00000000-0000-0000-0000-000000000000'),
 ('33333333-3333-3333-3333-333333333333','c@t.se','authenticated','authenticated','00000000-0000-0000-0000-000000000000');
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","email":"a@t.se","role":"authenticated"}';
insert into public.lists (id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','Test');
insert into public.items (list_id,name,pos) values ('aaaaaaaa-0000-0000-0000-000000000001','Mjölk',1);
insert into public.members (list_id,email) values ('aaaaaaaa-0000-0000-0000-000000000001','b@t.se');
do $$ begin
  if (select count(*) from public.members) <> 2 then raise exception 'A: skaparen blev inte medlem'; end if;
  begin insert into public.items (list_id,name,pos) values ('aaaaaaaa-0000-0000-0000-000000000001',' mjölk ',2);
    raise exception 'A: dubblett slapp igenom'; exception when unique_violation then null; end;
end $$;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","email":"b@t.se","role":"authenticated"}';
do $$ begin
  if (select count(*) from public.items) <> 1 then raise exception 'B (inbjuden) ser inte varan'; end if;
  insert into public.items (list_id,name,pos) values ('aaaaaaaa-0000-0000-0000-000000000001','Bröd',2);
end $$;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","email":"c@t.se","role":"authenticated"}';
do $$ begin
  if (select count(*) from public.lists) + (select count(*) from public.items) + (select count(*) from public.members) <> 0 then raise exception 'C (främling) ser data'; end if;
  begin insert into public.items (list_id,name,pos) values ('aaaaaaaa-0000-0000-0000-000000000001','Hack',3);
    raise exception 'C kunde skriva'; exception when insufficient_privilege then null; end;
  begin insert into public.members (list_id,email) values ('aaaaaaaa-0000-0000-0000-000000000001','c@t.se');
    raise exception 'C kunde bjuda in sig själv'; exception when insufficient_privilege then null; end;
  update public.lists set name='hackad'; delete from public.items;
end $$;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","email":"a@t.se","role":"authenticated"}';
do $$ begin
  if (select name from public.lists) <> 'Test' or (select count(*) from public.items) <> 2 then raise exception 'C lyckades ändra'; end if;
end $$;
select 'ALLA RLS-TESTER OK' as resultat;
rollback;
