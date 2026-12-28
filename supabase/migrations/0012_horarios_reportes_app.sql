-- Horarios, retardos y faltas; reportes; y checada personal por ubicación (Xayac Go).
-- Requiere 0011. Todo o nada. Sólo agrega: no cambia ni borra datos existentes.
begin;

-- ============ Horarios ============
-- Un horario no se edita: se crea otro y se reasigna, para que los retardos ya
-- calculados no cambien. Los turnos que cruzan la medianoche no se admiten
-- (las checadas alternan entrada/salida por día calendario).
create table horarios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null default mi_empresa() references empresas(id),
  nombre text not null check (trim(nombre) <> ''),
  hora_entrada time not null,
  hora_salida time not null,
  dias smallint[] not null check (cardinality(dias) between 1 and 7 and dias <@ array[1,2,3,4,5,6,7]::smallint[]), -- 1 = lunes
  tolerancia_min smallint not null default 10 check (tolerancia_min between 0 and 120),
  created_at timestamptz not null default now(),
  check (hora_salida > hora_entrada),
  unique (empresa_id, nombre),
  unique (empresa_id, id)
);

-- El horario de una persona a partir de una fecha. horario_id nulo = sin horario.
create table asignaciones_horario (
  empresa_id uuid not null default mi_empresa() references empresas(id),
  id_empleado text not null,
  desde date not null,
  horario_id uuid,
  created_at timestamptz not null default now(),
  primary key (empresa_id, id_empleado, desde),
  foreign key (empresa_id, id_empleado) references empleados on delete cascade,
  foreign key (empresa_id, horario_id) references horarios (empresa_id, id)
);

alter table horarios enable row level security;
alter table asignaciones_horario enable row level security;
create policy "RH gestiona" on horarios for all to authenticated
  using (empresa_id = mi_empresa() and es_rh()) with check (empresa_id = mi_empresa() and es_rh());
create policy "RH gestiona" on asignaciones_horario for all to authenticated
  using (empresa_id = mi_empresa() and es_rh()) with check (empresa_id = mi_empresa() and es_rh());
-- Explícito: los proyectos nuevos de Supabase ya no dan permisos por omisión.
revoke all on horarios, asignaciones_horario from anon, authenticated;
grant select, insert, delete on horarios to authenticated;
grant select, insert, update, delete on asignaciones_horario to authenticated;

-- ============ Asistencia por persona y día ============
-- estado: a_tiempo, retardo, presente (sin horario o en su descanso), falta,
--         por_llegar, descanso, sin_checar (sin horario asignado).
create function asistencia_dias(p_desde date, p_hasta date, p_empleado text default null)
returns table (
  dia date, id_empleado text, nombre text, puesto text, horario text, hora_entrada time,
  entrada timestamptz, salida timestamptz, ubicacion text, minutos int, retardo int, estado text
)
language plpgsql stable security definer set search_path = public as $$
declare
  v_empresa uuid := mi_empresa();
  v_zona text := zona_operacion();
begin
  if not es_rh() then raise exception 'Sólo RH puede consultar la asistencia'; end if;
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 92 then
    raise exception 'El periodo debe ser de 1 a 93 días';
  end if;
  return query
  with marcas as (
    select c.id_empleado as emp, (c.fecha at time zone v_zona)::date as d, c.fecha, c.tipo, u.nombre as ubi,
      lead(c.fecha) over w as sig, lead(c.tipo) over w as sig_tipo
    from checadas c left join ubicaciones u on u.id = c.ubicacion_id
    where c.empresa_id = v_empresa and (p_empleado is null or c.id_empleado = p_empleado)
      and c.fecha >= p_desde::timestamp at time zone v_zona
      and c.fecha < (p_hasta + 1)::timestamp at time zone v_zona
    window w as (partition by c.id_empleado, (c.fecha at time zone v_zona)::date order by c.fecha)
  ), resumen as (
    select m.emp, m.d,
      min(m.fecha) filter (where m.tipo = 'entrada') as ent,
      -- Si lo último fue una entrada (volvió de comer), sigue en turno: sin salida.
      max(m.fecha) filter (where m.tipo = 'salida' and m.sig is null) as sal,
      (array_agg(m.ubi order by m.fecha))[1] as ubi,
      (sum(extract(epoch from m.sig - m.fecha)) filter (where m.tipo = 'entrada' and m.sig_tipo = 'salida') / 60)::int as mins
    from marcas m group by m.emp, m.d
  ), base as (
    select g::date as d, e.id_empleado as emp, e.nombre as nom, e.puesto as pue, r.ent, r.sal, r.ubi, r.mins,
      h.nombre as hor, h.hora_entrada as prog, h.tolerancia_min as tol,
      extract(isodow from g)::smallint = any(h.dias) as laborable,
      (g::date + h.hora_entrada) at time zone v_zona as debe
    from generate_series(p_desde::timestamp, p_hasta::timestamp, interval '1 day') g
    cross join empleados e
    left join resumen r on r.emp = e.id_empleado and r.d = g::date
    left join lateral (
      select a.horario_id from asignaciones_horario a
      where a.empresa_id = v_empresa and a.id_empleado = e.id_empleado and a.desde <= g::date
      order by a.desde desc limit 1
    ) asig on true
    left join horarios h on h.empresa_id = v_empresa and h.id = asig.horario_id
    where e.empresa_id = v_empresa and (p_empleado is null or e.id_empleado = p_empleado)
      and (r.emp is not null or (e.estatus = 'activo' and (e.fecha_ingreso is null or e.fecha_ingreso <= g::date)))
  )
  select b.d, b.emp, b.nom, b.pue, b.hor, case when b.laborable then b.prog end, b.ent, b.sal, b.ubi, b.mins,
    case when b.laborable and date_trunc('minute', b.ent) > b.debe + make_interval(mins => b.tol)
      then (extract(epoch from date_trunc('minute', b.ent) - b.debe) / 60)::int else 0 end,
    case
      when b.ent is not null and b.laborable is not true then 'presente'
      when b.ent is not null and date_trunc('minute', b.ent) > b.debe + make_interval(mins => b.tol) then 'retardo'
      when b.ent is not null then 'a_tiempo'
      when b.hor is null then 'sin_checar'
      when not b.laborable then 'descanso'
      when now() <= b.debe + make_interval(mins => b.tol) then 'por_llegar'
      else 'falta'
    end
  from base b
  order by b.d, b.nom, b.emp;
end;
$$;

create function reporte_asistencia(p_desde date, p_hasta date)
returns table (
  id_empleado text, nombre text, puesto text, horario text,
  programados int, asistencias int, retardos int, minutos_retardo int, faltas int, minutos int
)
language sql stable security definer set search_path = public as $$
  select a.id_empleado, a.nombre, a.puesto, (array_agg(a.horario order by a.dia desc))[1],
    (count(*) filter (where a.estado in ('a_tiempo','retardo','falta')))::int,
    (count(a.entrada))::int,
    (count(*) filter (where a.estado = 'retardo'))::int,
    coalesce(sum(a.retardo), 0)::int,
    (count(*) filter (where a.estado = 'falta'))::int,
    coalesce(sum(a.minutos), 0)::int
  from asistencia_dias(p_desde, p_hasta) a
  group by a.id_empleado, a.nombre, a.puesto
  order by a.nombre, a.id_empleado;
$$;

-- ============ Xayac Go: cada persona checa con su propia cuenta ============
alter table empleados add column cuenta_id uuid unique references perfiles(id) on delete set null;
-- La cuenta se liga sólo con vincular_cuenta(), que valida la empresa.
create function _proteger_cuenta() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and new.cuenta_id is distinct from
     (case when tg_op = 'UPDATE' then old.cuenta_id end) then
    raise exception 'La cuenta se liga con vincular_cuenta()';
  end if;
  return new;
end;
$$;
create trigger proteger_cuenta before insert or update on empleados for each row execute function _proteger_cuenta();

alter table checadas drop constraint checadas_metodo_check;
alter table checadas add constraint checadas_metodo_check check (metodo in ('rostro', 'huella', 'app'));

create function _es_empleado() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'empleado');
$$;

-- Una cuenta de empleado sólo checa: no ve el catálogo ni pide uniformes.
create policy "empleado no ve catalogo" on empleados as restrictive for select to authenticated using (not _es_empleado());
create or replace function tiene_modulo(p_modulo text) returns boolean
language sql stable security definer set search_path = public as $$
  select mi_empresa() is not null and not _es_empleado() and _empresa_tiene(mi_empresa(), p_modulo);
$$;
create function _bloquear_empleado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if _es_empleado() then raise exception 'Usuario no autorizado'; end if;
  return new;
end;
$$;
create trigger bloquear_empleado before insert on solicitudes for each row execute function _bloquear_empleado();

-- Liga (o desliga, con correo vacío) la cuenta con la que una persona checa.
create function vincular_cuenta(p_empleado text, p_correo text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_empresa uuid := mi_empresa(); v_perfil perfiles%rowtype;
begin
  if not es_admin() then raise exception 'Sólo un administrador puede ligar cuentas'; end if;
  if coalesce(trim(p_correo), '') <> '' then
    select * into v_perfil from perfiles where empresa_id = v_empresa and lower(email) = lower(trim(p_correo));
    if not found then raise exception 'No hay una cuenta de tu empresa con ese correo'; end if;
    if exists (select 1 from dispositivos where id = v_perfil.id) then raise exception 'Esa cuenta es de un checador'; end if;
    if exists (select 1 from empleados where cuenta_id = v_perfil.id and not (empresa_id = v_empresa and id_empleado = p_empleado)) then
      raise exception 'Esa cuenta ya está ligada a otra persona';
    end if;
  end if;
  update empleados set cuenta_id = v_perfil.id, updated_at = now() where empresa_id = v_empresa and id_empleado = p_empleado;
  if not found then raise exception 'Empleado inexistente'; end if;
end;
$$;

-- Lo que la app necesita para mostrarse: la persona y sus checadas de hoy. Nulo si no hay empleado ligado.
create function mi_checador() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nombre', e.nombre, 'hoy', coalesce((
    select jsonb_agg(jsonb_build_object('tipo', c.tipo, 'fecha', c.fecha, 'ubicacion', u.nombre) order by c.fecha)
    from checadas c left join ubicaciones u on u.id = c.ubicacion_id
    where c.empresa_id = e.empresa_id and c.id_empleado = e.id_empleado
      and c.fecha >= date_trunc('day', now() at time zone zona_operacion()) at time zone zona_operacion()), '[]'))
  from empleados e
  where e.cuenta_id = auth.uid() and e.empresa_id = mi_empresa() and e.estatus = 'activo';
$$;

create function registrar_checada_app(p_lat double precision, p_lng double precision, p_precision double precision)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_emp empleados%rowtype; v_ubi ubicaciones%rowtype; v_dist int; v_ultima checadas%rowtype; v_tipo tipo_checada; v_tolerancia int;
begin
  select * into v_emp from empleados where cuenta_id = auth.uid() and empresa_id = mi_empresa() and estatus = 'activo';
  if not found then return jsonb_build_object('ok', false, 'error', 'Tu cuenta no está ligada a un empleado activo. Avisa a RH.'); end if;
  if p_lat is null or p_lng is null or p_precision is null
     or not (p_lat between -90 and 90 and p_lng between -180 and 180 and p_precision between 0 and 1000000) then
    return jsonb_build_object('ok', false, 'error', 'No se recibió tu ubicación. Intenta de nuevo.');
  end if;

  select * into v_ubi from ubicaciones where empresa_id = v_emp.empresa_id and activo
  order by distancia_metros(p_lat, p_lng, lat, lng) - radio_metros limit 1;
  if not found then return jsonb_build_object('ok', false, 'error', 'Tu empresa no tiene zonas para checar.'); end if;
  v_dist := distancia_metros(p_lat, p_lng, v_ubi.lat, v_ubi.lng);
  v_tolerancia := v_ubi.radio_metros + least(p_precision, 100)::int;
  if p_precision > 300 or v_dist > v_tolerancia then
    insert into checadas_rechazos (empresa_id, id_empleado, motivo, detalle, lat, lng, precision_m)
    values (v_emp.empresa_id, v_emp.id_empleado, case when p_precision > 300 then 'GPS_IMPRECISO' else 'FUERA_DE_ZONA' end,
      format('%s: %s m de %s (tolerancia %s m)', v_emp.nombre, v_dist, v_ubi.nombre, v_tolerancia), p_lat, p_lng, p_precision::int);
    return jsonb_build_object('ok', false, 'error', case when p_precision > 300
      then 'Tu ubicación es imprecisa. Activa la ubicación exacta e intenta de nuevo.'
      else format('Estás fuera de la zona: a %s m de %s.', v_dist, v_ubi.nombre) end);
  end if;

  -- El mismo candado que usa _guardar_checada: no se duplica con el kiosko.
  perform pg_advisory_xact_lock(hashtextextended(v_emp.empresa_id::text || v_emp.id_empleado, 0));
  select * into v_ultima from checadas
  where empresa_id = v_emp.empresa_id and id_empleado = v_emp.id_empleado
    and fecha >= date_trunc('day', now() at time zone zona_operacion()) at time zone zona_operacion()
  order by fecha desc limit 1;
  if found and now() - v_ultima.fecha < interval '2 minutes' then
    return jsonb_build_object('ok', true, 'duplicada', true, 'tipo', v_ultima.tipo, 'nombre', v_emp.nombre, 'ubicacion', v_ubi.nombre, 'hora', v_ultima.fecha);
  end if;
  v_tipo := case when v_ultima.tipo = 'entrada' then 'salida' else 'entrada' end;
  insert into checadas (empresa_id, id_empleado, tipo, ubicacion_id, lat, lng, precision_m, distancia_m, metodo)
  values (v_emp.empresa_id, v_emp.id_empleado, v_tipo, v_ubi.id, p_lat, p_lng, p_precision::int, v_dist, 'app');
  return jsonb_build_object('ok', true, 'tipo', v_tipo, 'nombre', v_emp.nombre, 'ubicacion', v_ubi.nombre, 'hora', now());
end;
$$;

revoke execute on function _proteger_cuenta(), _bloquear_empleado() from public, anon, authenticated;
revoke execute on function asistencia_dias(date, date, text), reporte_asistencia(date, date), vincular_cuenta(text, text),
  mi_checador(), registrar_checada_app(double precision, double precision, double precision), _es_empleado() from public, anon;
grant execute on function asistencia_dias(date, date, text), reporte_asistencia(date, date), vincular_cuenta(text, text),
  mi_checador(), registrar_checada_app(double precision, double precision, double precision), _es_empleado() to authenticated;

commit;
