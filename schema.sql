-- شغله مرة واحدة في Supabase > SQL Editor
-- حجز مواعيد من غير حساب ولا تسجيل دخول.
-- الجدول مقفول تمامًا على الزوار (RLS من غير policies): الكتابة بتتم بس من خلال دالة book_slot،
-- والمواعيد المحجوزة بتتقرا بس كأوقات (من غير أسماء أو أرقام) من خلال taken_booking_slots.

create table if not exists bookings(
 id bigint generated always as identity primary key,
 ref uuid not null unique,
 created_at timestamptz not null default now(),
 owner_name text not null check(char_length(owner_name) between 2 and 80),
 phone text not null check(phone ~ '^01[0125][0-9]{8}$'),
 pet_name text,
 service text not null default 'كشف' check(service in('كشف','تطعيم','متابعة')),
 starts_at timestamptz not null,
 status text not null default 'new' check(status in('new','confirmed','cancelled','done')));
create unique index if not exists bookings_one_per_slot on bookings(starts_at) where status<>'cancelled';
alter table bookings enable row level security;

-- مواعيد العيادة: 10ص-8م، كل نص ساعة، الجمعة إجازة (بتوقيت القاهرة)
create or replace function check_booking_slot() returns trigger language plpgsql as $$
declare t timestamp := new.starts_at at time zone 'Africa/Cairo';
begin
 if new.starts_at<now() or extract(dow from t)=5 or t::time<'10:00' or t::time>'19:30'
   or extract(minute from t) not in(0,30) or extract(second from t)<>0 then raise exception 'invalid slot'; end if;
 return new;
end $$;
drop trigger if exists booking_slot on bookings;
create trigger booking_slot before insert on bookings for each row execute function check_booking_slot();

-- المواعيد المحجوزة في فترة (أوقات بس)
create or replace function taken_booking_slots(d_from date,d_to date) returns setof timestamptz
language sql security definer set search_path=public as $$
 select starts_at from bookings where status<>'cancelled'
 and (starts_at at time zone 'Africa/Cairo')::date between d_from and least(d_to,d_from+14) $$;

-- تسجيل حجز. بترجّع: ok | duplicate | taken | invalid | limit
create or replace function book_slot(p_ref uuid,p_name text,p_phone text,p_pet text,p_service text,p_starts timestamptz)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if (select count(*) from bookings where phone=p_phone and status in('new','confirmed') and starts_at>now())>=3 then
  return jsonb_build_object('status','limit'); end if;
 insert into bookings(ref,owner_name,phone,pet_name,service,starts_at)
  values(p_ref,btrim(p_name),p_phone,nullif(btrim(coalesce(p_pet,'')),''),p_service,p_starts);
 return jsonb_build_object('status','ok');
exception
 when unique_violation then
  if exists(select 1 from bookings where ref=p_ref) then return jsonb_build_object('status','duplicate'); end if;
  return jsonb_build_object('status','taken');
 when others then return jsonb_build_object('status','invalid');
end $$;

revoke all on function taken_booking_slots(date,date),book_slot(uuid,text,text,text,text,timestamptz) from public;
grant execute on function taken_booking_slots(date,date),book_slot(uuid,text,text,text,text,timestamptz) to anon,authenticated;

-- اختياري: لو كنت شغلت النسخة القديمة (بحسابات) وعايز تمسحها:
-- drop table if exists appointments, pets, admins cascade;
-- drop function if exists is_admin(), check_slot(), taken(date);

-- إلغاء حجز (بيتمسح من الجدول). لازم رقم الموبايل + ميعاد الحجز بالظبط. بترجّع: ok | notfound
create or replace function cancel_booking(p_phone text,p_starts timestamptz)
returns jsonb language plpgsql security definer set search_path=public as $$
declare n int;
begin
 delete from bookings where phone=p_phone and starts_at=p_starts and status in('new','confirmed') and starts_at>now();
 get diagnostics n=row_count;
 return jsonb_build_object('status',case when n>0 then 'ok' else 'notfound' end);
end $$;
revoke all on function cancel_booking(text,timestamptz) from public;
grant execute on function cancel_booking(text,timestamptz) to anon,authenticated;
notify pgrst, 'reload schema';
