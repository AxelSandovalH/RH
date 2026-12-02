-- Alertas de uniformes antes de enviar la solicitud. Requiere 0009.
begin;
create function revisar_solicitud(p_empleado text, p_items jsonb) returns text[]
language plpgsql stable security definer set search_path = public as $$
begin
  if not tiene_modulo('uniformes') then raise exception 'Usuario no autorizado'; end if;
  if not exists (select 1 from empleados where empresa_id = mi_empresa() and id_empleado = p_empleado and estatus = 'activo') then
    raise exception 'Empleado inexistente o dado de baja';
  end if;
  return _alertas_uniformes(mi_empresa(), p_empleado, p_items, null);
end;
$$;
revoke execute on function revisar_solicitud(text, jsonb) from public, anon;
grant execute on function revisar_solicitud(text, jsonb) to authenticated;
commit;
