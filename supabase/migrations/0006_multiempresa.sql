-- Multiempresa y permisos. Requiere 0001 a 0005. Todo o nada.
-- Lo existente pasa a "Consorcio SEED". Cada fila pertenece a una empresa y
-- cada cuenta sólo ve la suya. Las cuentas nuevas nacen sin empresa e inactivas;
-- por ahora las asigna el operador de Xayac por SQL.
begin;

create table empresas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  zona_horaria text not null default 'America/Mexico_City',
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
insert into empresas (nombre) values ('Consorcio SEED');

alter table perfiles add column empresa_id uuid references empresas(id);
update perfiles set empresa_id = (select id from empresas) where activo;

-- ============ Quién soy ============
create function mi_empresa() returns uuid
language sql stable security definer set search_path = public as $$
  select p.empresa_id from perfiles p join empresas e on e.id = p.empresa_id and e.activo
  where p.id = auth.uid() and p.activo;
$$;
create or replace function es_rh() returns boolean
language sql stable security definer set search_path = public as $$
  select mi_empresa() is not null
    and exists (select 1 from perfiles where id = auth.uid() and rol in ('rh','admin') and activo);
$$;
create function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select mi_empresa() is not null
    and exists (select 1 from perfiles where id = auth.uid() and rol = 'admin' and activo);
$$;

-- ============ Columna empresa_id en todas las tablas ============
do $$
declare t text;
begin
  foreach t in array array['empleados','inventario','solicitudes','solicitud_items','movimientos_inventario',
    'ubicaciones','dispositivos','rostros','checadas','checadas_rechazos','huellas','enrolamientos_huella'] loop
    execute format('alter table %I add column empresa_id uuid references empresas(id)', t);
    execute format('update %I set empresa_id = (select id from empresas)', t);
    execute format('alter table %I alter column empresa_id set default mi_empresa()', t);
    if t <> 'checadas_rechazos' then  -- un equipo no registrado no tiene empresa
      execute format('alter table %I alter column empresa_id set not null', t);
    end if;
    execute format('create index on %I (empresa_id)', t);
  end loop;
end $$;

-- Lo que registra un equipo siempre es de la empresa del equipo.
create function _empresa_del_dispositivo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.dispositivo_id is not null then
    new.empresa_id := (select empresa_id from dispositivos where id = new.dispositivo_id);
  end if;
  return new;
end;
$$;
create trigger empresa_del_dispositivo before insert on checadas for each row execute function _empresa_del_dispositivo();
create trigger empresa_del_dispositivo before insert on checadas_rechazos for each row execute function _empresa_del_dispositivo();
create trigger empresa_del_dispositivo before insert on huellas for each row execute function _empresa_del_dispositivo();
create trigger empresa_del_dispositivo before insert on enrolamientos_huella for each row execute function _empresa_del_dispositivo();

-- ============ Llaves por empresa (dos empresas pueden tener un E001) ============
alter table solicitudes drop constraint solicitudes_id_empleado_fkey;
alter table rostros drop constraint rostros_id_empleado_fkey;
alter table checadas drop constraint checadas_id_empleado_fkey;
alter table huellas drop constraint huellas_id_empleado_fkey;
alter table enrolamientos_huella drop constraint enrolamientos_huella_id_empleado_fkey;
alter table solicitud_items drop constraint solicitud_items_sku_fkey;
alter table movimientos_inventario drop constraint movimientos_inventario_sku_fkey;
alter table empleados drop constraint empleados_pkey, add primary key (empresa_id, id_empleado);
alter table inventario drop constraint inventario_pkey, add primary key (empresa_id, sku);
alter table inventario drop constraint inventario_prenda_talla_key, add unique (empresa_id, prenda, talla);

alter table solicitudes add constraint solicitudes_id_empleado_fkey foreign key (empresa_id, id_empleado) references empleados;
alter table checadas add constraint checadas_id_empleado_fkey foreign key (empresa_id, id_empleado) references empleados;
alter table rostros add constraint rostros_id_empleado_fkey foreign key (empresa_id, id_empleado) references empleados on delete cascade;
alter table huellas add constraint huellas_id_empleado_fkey foreign key (empresa_id, id_empleado) references empleados on delete cascade;
alter table enrolamientos_huella add constraint enrolamientos_huella_id_empleado_fkey foreign key (empresa_id, id_empleado) references empleados on delete cascade;
alter table solicitud_items add constraint solicitud_items_sku_fkey foreign key (empresa_id, sku) references inventario;
alter table movimientos_inventario add constraint movimientos_inventario_sku_fkey foreign key (empresa_id, sku) references inventario;

-- Un equipo no puede apuntar a la ubicación de otra empresa.
alter table ubicaciones add unique (empresa_id, id);
alter table dispositivos drop constraint dispositivos_ubicacion_id_fkey;
alter table dispositivos add constraint dispositivos_ubicacion_id_fkey foreign key (empresa_id, ubicacion_id) references ubicaciones (empresa_id, id);
alter table dispositivos add unique (empresa_id, id);
alter table huellas drop constraint huellas_dispositivo_id_fkey;
alter table huellas add constraint huellas_dispositivo_id_fkey foreign key (empresa_id, dispositivo_id) references dispositivos (empresa_id, id) on delete cascade;
alter table enrolamientos_huella drop constraint enrolamientos_huella_dispositivo_id_fkey;
alter table enrolamientos_huella add constraint enrolamientos_huella_dispositivo_id_fkey foreign key (empresa_id, dispositivo_id) references dispositivos (empresa_id, id) on delete cascade;

-- ============ Funciones ============
create or replace function zona_operacion() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select e.zona_horaria from dispositivos d join empresas e on e.id = d.empresa_id where d.id = auth.uid()),
    (select zona_horaria from empresas where id = mi_empresa()),
    'America/Mexico_City');
$$;

create or replace function consumo_anual(p_empleado text) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(i.cantidad), 0)::int
  from solicitudes s join solicitud_items i on i.solicitud_id = s.id
  where s.empresa_id = mi_empresa() and s.id_empleado = p_empleado
    and s.estatus = 'entregada' and s.fecha_entrega >= now() - interval '12 months';
$$;

create or replace function crear_solicitud(p_empleado text, p_items jsonb, p_justificacion text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_empresa uuid := mi_empresa(); v_id uuid; v_nuevas int; v_excede boolean;
begin
  if v_empresa is null then raise exception 'Usuario no autorizado'; end if;
  if not exists (select 1 from empleados where empresa_id = v_empresa and id_empleado = p_empleado and estatus = 'activo') then
    raise exception 'Empleado inexistente o dado de baja';
  end if;
  select coalesce(sum((x->>'cantidad')::int), 0) into v_nuevas from jsonb_array_elements(p_items) x;
  if v_nuevas <= 0 then raise exception 'La solicitud no tiene prendas'; end if;
  v_excede := consumo_anual(p_empleado) + v_nuevas > 3;
  if v_excede and coalesce(trim(p_justificacion), '') = '' then
    raise exception 'LIMITE_ANUAL: se requiere justificación operativa';
  end if;
  insert into solicitudes (empresa_id, id_empleado, supervisor_id, estatus, excede_limite, justificacion)
  values (v_empresa, p_empleado, auth.uid(),
    case when v_excede then 'requiere_aprobacion' else 'pendiente' end::estatus_solicitud, v_excede, p_justificacion)
  returning id into v_id;
  insert into solicitud_items (empresa_id, solicitud_id, sku, cantidad)
  select v_empresa, v_id, x->>'sku', (x->>'cantidad')::int from jsonb_array_elements(p_items) x;
  return v_id;
end;
$$;

create or replace function entregar_solicitud(p_solicitud uuid, p_firma_url text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  r record; v_empresa uuid := mi_empresa();
begin
  if not es_rh() then raise exception 'Sólo RH puede entregar'; end if;
  perform 1 from solicitudes where id = p_solicitud and empresa_id = v_empresa and estatus in ('aprobada','surtida') for update;
  if not found then raise exception 'La solicitud no está aprobada o no existe'; end if;
  for r in select sku, sum(cantidad)::int as cantidad from solicitud_items
           where solicitud_id = p_solicitud group by sku order by sku loop
    update inventario set cantidad_disponible = cantidad_disponible - r.cantidad
    where empresa_id = v_empresa and sku = r.sku and cantidad_disponible >= r.cantidad;
    if not found then raise exception 'Stock insuficiente para %', r.sku; end if;
    insert into movimientos_inventario (empresa_id, sku, tipo, cantidad, solicitud_id, nota)
    values (v_empresa, r.sku, 'salida', -r.cantidad, p_solicitud, 'Entrega de solicitud');
  end loop;
  update solicitudes set estatus = 'entregada', fecha_entrega = now(),
    firma_url = coalesce(p_firma_url, firma_url), updated_at = now() where id = p_solicitud;
end;
$$;

create or replace function registrar_movimiento_inventario(p_sku text, p_cantidad integer, p_nota text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_nueva int; v_empresa uuid := mi_empresa();
begin
  if not es_rh() then raise exception 'Sólo RH puede mover inventario'; end if;
  if p_cantidad is null or p_cantidad = 0 then raise exception 'La cantidad no puede ser cero'; end if;
  update inventario set cantidad_disponible = cantidad_disponible + p_cantidad
  where empresa_id = v_empresa and sku = p_sku and cantidad_disponible + p_cantidad >= 0
  returning cantidad_disponible into v_nueva;
  if not found then raise exception 'SKU inexistente o el ajuste dejaría stock negativo'; end if;
  insert into movimientos_inventario (empresa_id, sku, tipo, cantidad, nota)
  values (v_empresa, p_sku, case when p_cantidad > 0 then 'entrada' else 'ajuste' end::tipo_movimiento, p_cantidad, p_nota);
  return v_nueva;
end;
$$;

create or replace function _guardar_checada(
  p_disp uuid, p_ubi uuid, p_emp text, p_nombre text, p_metodo text,
  p_lat double precision, p_lng double precision, p_precision double precision,
  p_dist int, p_simil double precision, p_foto_path text, p_ubi_nombre text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_empresa uuid; v_ultima checadas%rowtype; v_tipo tipo_checada; v_inicio_dia timestamptz;
begin
  select d.empresa_id into v_empresa from dispositivos d join empresas e on e.id = d.empresa_id and e.activo where d.id = p_disp;
  if not found then return jsonb_build_object('ok', false, 'error', 'La empresa de este checador está inactiva'); end if;
  -- Dos equipos a la vez no pueden registrar dos entradas de la misma persona.
  perform pg_advisory_xact_lock(hashtextextended(v_empresa::text || p_emp, 0));
  v_inicio_dia := date_trunc('day', now() at time zone zona_operacion()) at time zone zona_operacion();
  select * into v_ultima from checadas
  where empresa_id = v_empresa and id_empleado = p_emp and fecha >= v_inicio_dia order by fecha desc limit 1;
  if found and now() - v_ultima.fecha < interval '2 minutes' then
    return jsonb_build_object('ok', true, 'duplicada', true, 'tipo', v_ultima.tipo, 'nombre', p_nombre, 'hora', v_ultima.fecha);
  end if;
  v_tipo := case when v_ultima.tipo = 'entrada' then 'salida' else 'entrada' end;
  insert into checadas (empresa_id, id_empleado, tipo, dispositivo_id, ubicacion_id, lat, lng, precision_m, distancia_m, similitud, foto_path, metodo)
  values (v_empresa, p_emp, v_tipo, p_disp, p_ubi, p_lat, p_lng, p_precision::int, p_dist, p_simil, p_foto_path, p_metodo);
  return jsonb_build_object('ok', true, 'tipo', v_tipo, 'nombre', p_nombre, 'ubicacion', p_ubi_nombre, 'hora', now());
end;
$$;

create or replace function registrar_checada(
  p_descriptor double precision[], p_lat double precision, p_lng double precision,
  p_precision double precision default null, p_foto_path text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v record; v_emp text; v_nombre text; v_simil double precision;
begin
  -- Sin esto, un descriptor incompleto da distancia nula y pasaría el umbral.
  if p_descriptor is null or cardinality(p_descriptor) <> 128 or array_position(p_descriptor, null) is not null then
    return jsonb_build_object('ok', false, 'error', 'Lectura de rostro inválida');
  end if;
  select * into v from _validar_dispositivo(p_lat, p_lng, p_precision, p_foto_path);
  if v.o_error is not null then return v.o_error; end if;
  select r.id_empleado, e.nombre, distancia_facial(r.descriptor, p_descriptor) as d into v_emp, v_nombre, v_simil
  from rostros r join empleados e on e.empresa_id = r.empresa_id and e.id_empleado = r.id_empleado
  where r.empresa_id = (v.o_disp).empresa_id and e.estatus = 'activo' order by d asc limit 1;
  if v_emp is null or v_simil is null or v_simil = 'NaN' or v_simil > 0.5 then
    insert into checadas_rechazos (dispositivo_id, motivo, detalle, lat, lng, precision_m, foto_path)
    values ((v.o_disp).id, 'NO_RECONOCIDO', case when v_emp is null then 'sin rostros registrados'
      else format('mejor distancia %s', round(v_simil::numeric, 3)) end, p_lat, p_lng, p_precision::int, p_foto_path);
    return jsonb_build_object('ok', false, 'error', 'No te reconocí. Acércate y mira a la cámara.');
  end if;
  return _guardar_checada((v.o_disp).id, (v.o_ubi).id, v_emp, v_nombre, 'rostro',
    p_lat, p_lng, p_precision, v.o_dist, v_simil, p_foto_path, (v.o_ubi).nombre);
end;
$$;

create or replace function registrar_checada_huella(
  p_slot integer, p_lat double precision default null, p_lng double precision default null,
  p_precision double precision default null, p_foto_path text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v record; v_emp text; v_nombre text;
begin
  select * into v from _validar_dispositivo(p_lat, p_lng, p_precision, p_foto_path);
  if v.o_error is not null then return v.o_error; end if;
  select h.id_empleado, e.nombre into v_emp, v_nombre
  from huellas h join empleados e on e.empresa_id = h.empresa_id and e.id_empleado = h.id_empleado
  where h.dispositivo_id = (v.o_disp).id and h.slot = p_slot and e.estatus = 'activo';
  if v_emp is null then
    insert into checadas_rechazos (dispositivo_id, motivo, detalle, lat, lng, precision_m, foto_path)
    values ((v.o_disp).id, 'HUELLA_SIN_EMPLEADO', format('posición %s del lector', p_slot), p_lat, p_lng, p_precision::int, p_foto_path);
    return jsonb_build_object('ok', false, 'error', 'Esta huella no está asignada a ningún empleado activo. Avisa a RH.');
  end if;
  return _guardar_checada((v.o_disp).id, (v.o_ubi).id, v_emp, v_nombre, 'huella',
    p_lat, p_lng, p_precision, v.o_dist, null, p_foto_path, (v.o_ubi).nombre);
end;
$$;

create or replace function mi_enrolamiento_pendiente() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', en.id, 'id_empleado', en.id_empleado, 'nombre', e.nombre)
  from enrolamientos_huella en join empleados e on e.empresa_id = en.empresa_id and e.id_empleado = en.id_empleado
  where en.dispositivo_id = auth.uid() and en.estado = 'pendiente' and en.created_at > now() - interval '10 minutes'
  order by en.created_at desc limit 1;
$$;

revoke execute on function mi_empresa(), es_admin(), zona_operacion(), _empresa_del_dispositivo() from public, anon;
grant execute on function mi_empresa(), es_admin() to authenticated;

-- ============ Permisos: se reemplazan todos ============
do $$
declare r record;
begin
  for r in select tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on %I', r.policyname, r.tablename);
  end loop;
end $$;
alter table empresas enable row level security;

create policy "ver mi empresa" on empresas for select to authenticated using (id = mi_empresa());

create policy "ver perfil propio o de mi empresa" on perfiles for select to authenticated
  using (id = auth.uid() or (es_rh() and empresa_id = mi_empresa()));
create policy "admin gestiona perfiles" on perfiles for update to authenticated
  using (es_admin() and empresa_id = mi_empresa()) with check (es_admin() and empresa_id = mi_empresa());

create policy "leer empleados" on empleados for select to authenticated
  using (empresa_id = mi_empresa() and (estatus = 'activo' or es_rh()));
create policy "leer inventario" on inventario for select to authenticated using (empresa_id = mi_empresa());
create policy "ver solicitudes" on solicitudes for select to authenticated
  using (empresa_id = mi_empresa() and (supervisor_id = auth.uid() or es_rh()));
-- 'entregada' sólo se alcanza con entregar_solicitud(), que descuenta el inventario.
create policy "RH actualiza solicitudes" on solicitudes for update to authenticated
  using (empresa_id = mi_empresa() and es_rh() and estatus <> 'entregada')
  with check (empresa_id = mi_empresa() and es_rh() and estatus <> 'entregada');
create policy "ver items" on solicitud_items for select to authenticated
  using (empresa_id = mi_empresa() and exists (select 1 from solicitudes s where s.id = solicitud_id and (s.supervisor_id = auth.uid() or es_rh())));
-- Los movimientos y las checadas sólo los escriben las funciones.
create policy "RH ve movimientos" on movimientos_inventario for select to authenticated using (empresa_id = mi_empresa() and es_rh());
create policy "RH ve checadas" on checadas for select to authenticated using (empresa_id = mi_empresa() and es_rh());
create policy "RH ve rechazos" on checadas_rechazos for select to authenticated using (empresa_id = mi_empresa() and es_rh());

do $$
declare t text;
begin
  foreach t in array array['empleados','inventario','ubicaciones','dispositivos','rostros','huellas','enrolamientos_huella'] loop
    execute format('create policy "RH gestiona" on %I for all to authenticated using (empresa_id = mi_empresa() and es_rh()) with check (empresa_id = mi_empresa() and es_rh())', t);
  end loop;
end $$;

-- Un admin edita rol y estado, nunca la empresa ni la identidad de la cuenta.
revoke update on perfiles from authenticated, anon;
grant update (nombre, rol, activo) on perfiles to authenticated;
-- El stock sólo cambia con registrar_movimiento_inventario() o una entrega.
revoke update on inventario from authenticated, anon;
grant update (prenda, talla, stock_minimo, ubicacion) on inventario to authenticated;

-- ============ Fotos ============
drop policy "RH gestiona fotos" on storage.objects;
drop policy "checador sube fotos" on storage.objects;
create function _mi_dispositivo_activo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from dispositivos where id = auth.uid() and activo);
$$;
revoke execute on function _mi_dispositivo_activo() from public, anon;
grant execute on function _mi_dispositivo_activo() to authenticated;
create policy "checador sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'asistencia' and (storage.foldername(name))[1] = 'checadas'
    and (storage.foldername(name))[2] = auth.uid()::text and public._mi_dispositivo_activo());
-- rostros/<empresa>/<empleado>/archivo
create policy "RH sube rostros" on storage.objects for insert to authenticated
  with check (bucket_id = 'asistencia' and public.es_rh() and (storage.foldername(name))[1] = 'rostros'
    and (storage.foldername(name))[2] = public.mi_empresa()::text);
create policy "RH ve fotos" on storage.objects for select to authenticated
  using (bucket_id = 'asistencia' and public.es_rh() and (
    (storage.foldername(name))[2] = public.mi_empresa()::text
    or exists (select 1 from public.rostros r where r.foto_path = objects.name and r.empresa_id = public.mi_empresa())
    or exists (select 1 from public.dispositivos d where d.id::text = (storage.foldername(objects.name))[2]
               and d.empresa_id = public.mi_empresa())));
create policy "RH borra rostros" on storage.objects for delete to authenticated
  using (bucket_id = 'asistencia' and public.es_rh() and (storage.foldername(name))[1] = 'rostros'
    and (storage.foldername(name))[2] = public.mi_empresa()::text);

commit;
