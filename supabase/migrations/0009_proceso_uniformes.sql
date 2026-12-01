-- Proceso de uniformes v3. Requiere 0008 ya aplicada. Todo o nada.
-- Reglas (van las dos): más de 3 prendas en 12 meses, y mismo artículo en 6 meses.
-- "Artículo" es la prenda, sin importar la talla.
-- 'surtida' = autorizada con stock apartado; 'en_espera' = autorizada sin stock.
begin;

alter table inventario add column cantidad_apartada integer not null default 0;
alter table inventario add constraint apartado_valido check (cantidad_apartada between 0 and cantidad_disponible);
alter table solicitudes add column alertas text[] not null default '{}';
alter table solicitudes add column motivo_excepcion text;

-- Las que ya estaban 'surtida' no tenían stock apartado: se vuelven a revisar.
update solicitudes set estatus = 'aprobada' where estatus = 'surtida';

-- Un candado por empresa: nadie aparta dos veces la misma pieza.
create function _candado_stock(p_empresa uuid) returns void
language sql security definer set search_path = public as $$
  select pg_advisory_xact_lock(hashtextextended('stock' || p_empresa::text, 0));
$$;

-- Cuenta lo entregado y lo ya apartado, sin la propia solicitud.
create function _alertas_uniformes(p_empresa uuid, p_empleado text, p_items jsonb, p_excluir uuid) returns text[]
language plpgsql stable security definer set search_path = public as $$
declare
  v_previas int; v_nuevas int; v_alertas text[] := '{}'; r record;
begin
  select coalesce(sum((x->>'cantidad')::int), 0) into v_nuevas from jsonb_array_elements(p_items) x;
  select coalesce(sum(i.cantidad), 0) into v_previas
  from solicitudes s join solicitud_items i on i.solicitud_id = s.id
  where s.empresa_id = p_empresa and s.id_empleado = p_empleado and s.id is distinct from p_excluir
    and (s.estatus = 'surtida' or (s.estatus = 'entregada' and s.fecha_entrega >= now() - interval '12 months'));
  if v_previas + v_nuevas > 3 then
    v_alertas := v_alertas || format('LIMITE_ANUAL: serían %s prendas en 12 meses (límite 3)', v_previas + v_nuevas);
  end if;

  for r in
    select n.prenda, max(coalesce(s.fecha_entrega, s.updated_at)) as ultima
    from jsonb_array_elements(p_items) x
    join inventario n on n.empresa_id = p_empresa and n.sku = x->>'sku'
    join inventario a on a.empresa_id = p_empresa and a.prenda = n.prenda
    join solicitud_items i on i.empresa_id = p_empresa and i.sku = a.sku
    join solicitudes s on s.id = i.solicitud_id and s.id_empleado = p_empleado and s.id is distinct from p_excluir
      and (s.estatus = 'surtida' or (s.estatus = 'entregada' and s.fecha_entrega > now() - interval '6 months'))
    group by n.prenda order by n.prenda
  loop
    v_alertas := v_alertas || format('ARTICULO_6_MESES: %s, último %s', r.prenda, to_char(r.ultima at time zone zona_operacion(), 'DD/MM/YYYY'));
  end loop;
  return v_alertas;
end;
$$;

create function _items_json(p_solicitud uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('sku', sku, 'cantidad', cantidad)), '[]')
  from solicitud_items where solicitud_id = p_solicitud;
$$;

-- Aparta todo o nada. No se surte parcialmente.
create function _apartar(p_solicitud uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_empresa uuid;
begin
  select empresa_id into v_empresa from solicitudes where id = p_solicitud;
  if exists (
    select 1 from (select sku, sum(cantidad) as n from solicitud_items where solicitud_id = p_solicitud group by sku) i
    join inventario v on v.empresa_id = v_empresa and v.sku = i.sku
    where v.cantidad_disponible - v.cantidad_apartada < i.n) then
    return false;
  end if;
  update inventario v set cantidad_apartada = v.cantidad_apartada + i.n
  from (select sku, sum(cantidad)::int as n from solicitud_items where solicitud_id = p_solicitud group by sku) i
  where v.empresa_id = v_empresa and v.sku = i.sku;
  update solicitudes set estatus = 'surtida', updated_at = now() where id = p_solicitud;
  return true;
end;
$$;

create function _liberar(p_solicitud uuid) returns void
language sql security definer set search_path = public as $$
  update inventario v set cantidad_apartada = v.cantidad_apartada - i.n
  from (select empresa_id, sku, sum(cantidad)::int as n from solicitud_items where solicitud_id = p_solicitud group by 1, 2) i
  where v.empresa_id = i.empresa_id and v.sku = i.sku;
$$;

-- Al haber stock libre, surte por antigüedad.
create function _surtir_espera(p_empresa uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from solicitudes where empresa_id = p_empresa and estatus = 'en_espera' order by fecha_solicitud, id loop
    perform _apartar(r.id);
  end loop;
end;
$$;

create or replace function crear_solicitud(p_empleado text, p_items jsonb, p_justificacion text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_empresa uuid := mi_empresa(); v_id uuid; v_alertas text[]; v_limite boolean;
begin
  if v_empresa is null then raise exception 'Usuario no autorizado'; end if;
  perform _candado_stock(v_empresa);
  if not exists (select 1 from empleados where empresa_id = v_empresa and id_empleado = p_empleado and estatus = 'activo') then
    raise exception 'Empleado inexistente o dado de baja';
  end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then raise exception 'La solicitud no tiene prendas'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) x where coalesce((x->>'cantidad')::int, 0) <= 0) then
    raise exception 'Las cantidades deben ser mayores a cero';
  end if;
  v_alertas := _alertas_uniformes(v_empresa, p_empleado, p_items, null);
  v_limite := exists (select 1 from unnest(v_alertas) a where a like 'LIMITE_ANUAL%');
  if v_limite and coalesce(trim(p_justificacion), '') = '' then
    raise exception 'LIMITE_ANUAL: se requiere justificación operativa';
  end if;
  insert into solicitudes (empresa_id, id_empleado, supervisor_id, estatus, excede_limite, justificacion, alertas)
  values (v_empresa, p_empleado, auth.uid(),
    case when v_alertas = '{}' then 'pendiente' else 'requiere_aprobacion' end::estatus_solicitud, v_limite, p_justificacion, v_alertas)
  returning id into v_id;
  insert into solicitud_items (empresa_id, solicitud_id, sku, cantidad)
  select v_empresa, v_id, x->>'sku', (x->>'cantidad')::int from jsonb_array_elements(p_items) x;
  return v_id;
end;
$$;

-- Autoriza y revisa existencia. Devuelve el estatus: 'surtida' o 'en_espera'.
create function autorizar_solicitud(p_solicitud uuid, p_motivo text default null) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_empresa uuid := mi_empresa(); s solicitudes%rowtype; v_alertas text[];
begin
  if not es_rh() then raise exception 'Sólo RH puede autorizar'; end if;
  perform _candado_stock(v_empresa);
  select * into s from solicitudes where id = p_solicitud and empresa_id = v_empresa
    and estatus in ('pendiente','requiere_aprobacion','aprobada') for update;
  if not found then raise exception 'La solicitud ya fue atendida o no existe'; end if;
  if not exists (select 1 from empleados where empresa_id = v_empresa and id_empleado = s.id_empleado and estatus = 'activo') then
    raise exception 'El empleado está dado de baja';
  end if;
  -- Se vuelve a revisar: pudo recibir algo desde que se pidió.
  v_alertas := _alertas_uniformes(v_empresa, s.id_empleado, _items_json(s.id), s.id);
  if v_alertas <> '{}' and s.estatus <> 'aprobada' and coalesce(trim(p_motivo), '') = '' then
    raise exception 'MOTIVO: escribe el motivo de la excepción (%)', array_to_string(v_alertas, '; ');
  end if;
  update solicitudes set alertas = v_alertas, motivo_excepcion = coalesce(nullif(trim(p_motivo), ''), motivo_excepcion),
    aprobada_por = auth.uid(), estatus = 'en_espera', updated_at = now() where id = s.id;
  -- No se adelanta a quien ya esperaba la misma prenda y talla.
  if not exists (
    select 1 from solicitudes o join solicitud_items oi on oi.solicitud_id = o.id
    join solicitud_items mi on mi.solicitud_id = s.id and mi.sku = oi.sku
    where o.empresa_id = v_empresa and o.estatus = 'en_espera' and o.id <> s.id
      and (o.fecha_solicitud, o.id) < (s.fecha_solicitud, s.id)) then
    perform _apartar(s.id);
  else
    perform _surtir_espera(v_empresa);
  end if;
  return (select estatus::text from solicitudes where id = s.id);
end;
$$;

create function rechazar_solicitud(p_solicitud uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_rh() then raise exception 'Sólo RH puede rechazar'; end if;
  if coalesce(trim(p_motivo), '') = '' then raise exception 'Escribe el motivo del rechazo'; end if;
  update solicitudes set estatus = 'rechazada', motivo_rechazo = trim(p_motivo), updated_at = now()
  where id = p_solicitud and empresa_id = mi_empresa() and estatus in ('pendiente','requiere_aprobacion');
  if not found then raise exception 'La solicitud ya fue atendida o no existe'; end if;
end;
$$;

create function cancelar_solicitud(p_solicitud uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare v_empresa uuid := mi_empresa(); v_estatus estatus_solicitud;
begin
  if not es_rh() then raise exception 'Sólo RH puede cancelar'; end if;
  if coalesce(trim(p_motivo), '') = '' then raise exception 'Escribe el motivo de la cancelación'; end if;
  perform _candado_stock(v_empresa);
  select estatus into v_estatus from solicitudes where id = p_solicitud and empresa_id = v_empresa
    and estatus in ('aprobada','en_espera','surtida') for update;
  if not found then raise exception 'La solicitud no se puede cancelar'; end if;
  if v_estatus = 'surtida' then perform _liberar(p_solicitud); end if;
  update solicitudes set estatus = 'cancelada', motivo_rechazo = trim(p_motivo), updated_at = now() where id = p_solicitud;
  perform _surtir_espera(v_empresa);
end;
$$;

create or replace function entregar_solicitud(p_solicitud uuid, p_firma_url text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r record; v_empresa uuid := mi_empresa();
begin
  if not es_rh() then raise exception 'Sólo RH puede entregar'; end if;
  perform _candado_stock(v_empresa);
  perform 1 from solicitudes where id = p_solicitud and empresa_id = v_empresa and estatus = 'surtida' for update;
  if not found then raise exception 'La solicitud no tiene stock apartado o no existe'; end if;
  for r in select sku, sum(cantidad)::int as n from solicitud_items where solicitud_id = p_solicitud group by sku order by sku loop
    update inventario set cantidad_disponible = cantidad_disponible - r.n, cantidad_apartada = cantidad_apartada - r.n
    where empresa_id = v_empresa and sku = r.sku;
    insert into movimientos_inventario (empresa_id, sku, tipo, cantidad, solicitud_id, nota)
    values (v_empresa, r.sku, 'salida', -r.n, p_solicitud, 'Entrega de solicitud');
  end loop;
  update solicitudes set estatus = 'entregada', fecha_entrega = now(),
    firma_url = coalesce(p_firma_url, firma_url), updated_at = now() where id = p_solicitud;
end;
$$;

create or replace function registrar_movimiento_inventario(p_sku text, p_cantidad integer, p_nota text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare v_nueva int; v_empresa uuid := mi_empresa();
begin
  if not es_rh() then raise exception 'Sólo RH puede mover inventario'; end if;
  if p_cantidad is null or p_cantidad = 0 then raise exception 'La cantidad no puede ser cero'; end if;
  perform _candado_stock(v_empresa);
  update inventario set cantidad_disponible = cantidad_disponible + p_cantidad
  where empresa_id = v_empresa and sku = p_sku and cantidad_disponible + p_cantidad >= cantidad_apartada
  returning cantidad_disponible into v_nueva;
  if not found then raise exception 'SKU inexistente, o el ajuste toca piezas apartadas'; end if;
  insert into movimientos_inventario (empresa_id, sku, tipo, cantidad, nota)
  values (v_empresa, p_sku, case when p_cantidad > 0 then 'entrada' else 'ajuste' end::tipo_movimiento, p_cantidad, p_nota);
  if p_cantidad > 0 then perform _surtir_espera(v_empresa); end if;
  return v_nueva;
end;
$$;

-- Al dar de baja se cancela lo que no tiene piezas apartadas. Lo apartado
-- no: las prendas pueden estar ya con el supervisor, y RH decide.
create function _cancelar_por_baja() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update solicitudes set estatus = 'cancelada', motivo_rechazo = 'Baja del colaborador', updated_at = now()
  where empresa_id = new.empresa_id and id_empleado = new.id_empleado
    and estatus in ('pendiente','requiere_aprobacion','aprobada','en_espera');
  return new;
end;
$$;
create trigger cancelar_por_baja after update of estatus on empleados for each row
  when (new.estatus = 'baja' and old.estatus is distinct from new.estatus) execute function _cancelar_por_baja();

-- Todo cambio de una solicitud pasa por las funciones.
drop policy "RH actualiza solicitudes" on solicitudes;
-- Los SKU con historial no se borran ni cambian de prenda (rompería la regla de 6 meses).
revoke update on inventario from authenticated, anon;
grant update (stock_minimo, ubicacion) on inventario to authenticated;
revoke insert on inventario from authenticated, anon;
grant insert (empresa_id, sku, prenda, talla, cantidad_disponible, stock_minimo, ubicacion) on inventario to authenticated;

revoke execute on function _candado_stock(uuid), _alertas_uniformes(uuid, text, jsonb, uuid), _items_json(uuid), _apartar(uuid),
  _liberar(uuid), _surtir_espera(uuid), _cancelar_por_baja() from public, anon, authenticated;
revoke execute on function autorizar_solicitud(uuid, text), rechazar_solicitud(uuid, text), cancelar_solicitud(uuid, text) from public, anon;
grant execute on function autorizar_solicitud(uuid, text), rechazar_solicitud(uuid, text), cancelar_solicitud(uuid, text) to authenticated;

commit;
