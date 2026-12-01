-- Módulos que cada empresa tiene contratados. Requiere 0006. Todo o nada.
-- Sólo el operador de Xayac activa módulos (por SQL); el cliente los solicita.
-- Desactivar un módulo oculta sus datos, no los borra.
begin;

create table modulos (
  clave text primary key,
  nombre text not null,
  descripcion text not null,
  incluido boolean not null default false,  -- viene en la versión de entrada
  orden integer not null default 0
);
insert into modulos values
  ('asistencia', 'Asistencia', 'Checador por rostro con foto y ubicación, y consulta de asistencia por día.', true, 1),
  ('empleados', 'Empleados', 'Catálogo de colaboradores: puesto, servicio y tallas.', true, 2),
  ('uniformes', 'Uniformes y EPP', 'Inventario por prenda y talla, aprobaciones y entregas.', false, 3),
  ('huella', 'Huella dactilar', 'Checada con lector de huella en un kiosko fijo.', false, 4);

create table empresa_modulos (
  empresa_id uuid not null references empresas(id) on delete cascade,
  modulo text not null references modulos(clave),
  vence date,                               -- null = sin vencimiento
  created_at timestamptz not null default now(),
  primary key (empresa_id, modulo)
);
-- Las empresas actuales conservan todo lo que ya usan.
insert into empresa_modulos (empresa_id, modulo)
select e.id, m.clave from empresas e cross join modulos m where not m.incluido;

create table solicitudes_modulo (
  id bigint generated always as identity primary key,
  empresa_id uuid not null default mi_empresa() references empresas(id) on delete cascade,
  modulo text not null references modulos(clave),
  solicitado_por uuid not null default auth.uid() references perfiles(id),
  estado text not null default 'pendiente' check (estado in ('pendiente','atendida','cancelada')),
  created_at timestamptz not null default now()
);
create unique index on solicitudes_modulo (empresa_id, modulo) where estado = 'pendiente';

create function _empresa_tiene(p_empresa uuid, p_modulo text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from modulos where clave = p_modulo and incluido)
    or exists (select 1 from empresa_modulos where empresa_id = p_empresa and modulo = p_modulo
               and (vence is null or vence >= (now() at time zone 'America/Mexico_City')::date));
$$;
create function tiene_modulo(p_modulo text) returns boolean
language sql stable security definer set search_path = public as $$
  select mi_empresa() is not null and _empresa_tiene(mi_empresa(), p_modulo);
$$;
create function mis_modulos() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(clave order by orden), '{}') from modulos where tiene_modulo(clave);
$$;
revoke execute on function _empresa_tiene(uuid, text) from public, anon, authenticated;
revoke execute on function tiene_modulo(text), mis_modulos() from public, anon;
grant execute on function tiene_modulo(text), mis_modulos() to authenticated;

-- ============ Permisos ============
alter table modulos enable row level security;
alter table empresa_modulos enable row level security;
alter table solicitudes_modulo enable row level security;
create policy "ver catalogo" on modulos for select to authenticated using (mi_empresa() is not null);
create policy "ver mis modulos" on empresa_modulos for select to authenticated using (empresa_id = mi_empresa());
create policy "RH ve sus pedidos" on solicitudes_modulo for select to authenticated using (empresa_id = mi_empresa() and es_rh());
create policy "admin pide modulos" on solicitudes_modulo for insert to authenticated
  with check (empresa_id = mi_empresa() and es_admin() and solicitado_por = auth.uid() and estado = 'pendiente' and not tiene_modulo(modulo));

-- Restrictivas: se suman a las de 0006. Las funciones se frenan con el trigger.
do $$
declare t text;
begin
  foreach t in array array['inventario','solicitudes','solicitud_items','movimientos_inventario'] loop
    execute format('create policy "requiere uniformes" on %I as restrictive for all to authenticated using (tiene_modulo(''uniformes'')) with check (tiene_modulo(''uniformes''))', t);
  end loop;
  foreach t in array array['huellas','enrolamientos_huella'] loop
    execute format('create policy "requiere huella" on %I as restrictive for all to authenticated using (tiene_modulo(''huella'')) with check (tiene_modulo(''huella''))', t);
  end loop;
end $$;

create function _exigir_modulo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not _empresa_tiene(new.empresa_id, tg_argv[0]) then
    raise exception 'MODULO_NO_CONTRATADO: %', tg_argv[0];
  end if;
  return new;
end;
$$;
revoke execute on function _exigir_modulo() from public, anon, authenticated;
-- El prefijo z_ hace que corra después del trigger que asigna la empresa.
create trigger z_exigir_modulo before insert or update on inventario for each row execute function _exigir_modulo('uniformes');
create trigger z_exigir_modulo before insert or update on solicitudes for each row execute function _exigir_modulo('uniformes');
create trigger z_exigir_modulo before insert on huellas for each row execute function _exigir_modulo('huella');
create trigger z_exigir_modulo before insert or update on enrolamientos_huella for each row execute function _exigir_modulo('huella');
create trigger z_exigir_modulo before insert on checadas for each row when (new.metodo = 'huella') execute function _exigir_modulo('huella');

commit;
