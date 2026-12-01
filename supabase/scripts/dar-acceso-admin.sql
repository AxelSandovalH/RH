-- Da acceso de administrador de una empresa a una cuenta YA creada en
-- Authentication → Users. Se puede correr varias veces. Requiere 0006.
-- No toca contraseñas. Cambia sólo las dos líneas marcadas.
do $$
declare
  v_correo  text := 'jldelossantos.san@gmail.com';  -- <- correo
  v_empresa text := 'Consorcio SEED';               -- <- empresa
  v_id uuid;
  v_emp uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(trim(v_correo));
  if v_id is null then
    raise exception 'No existe la cuenta %. Créala en Authentication → Users → Add user (con Auto Confirm).', v_correo;
  end if;
  select id into v_emp from public.empresas where nombre = v_empresa and activo;
  if v_emp is null then raise exception 'No existe la empresa activa %', v_empresa; end if;
  if exists (select 1 from public.dispositivos where id = v_id) then
    raise exception 'La cuenta % es un checador. Usa otra cuenta para el panel.', v_correo;
  end if;

  insert into public.perfiles (id, nombre, email, rol, activo, empresa_id)
  values (v_id, v_correo, v_correo, 'admin', true, v_emp)
  on conflict (id) do update
    set rol = 'admin', activo = true, empresa_id = v_emp, email = excluded.email;
end $$;

-- Comprobación: tu correo debe decir admin, true, Consorcio SEED y correo_confirmado = true
select p.email, p.rol, p.activo, e.nombre as empresa, u.email_confirmed_at is not null as correo_confirmado
from public.perfiles p
join auth.users u on u.id = p.id
left join public.empresas e on e.id = p.empresa_id
where p.rol = 'admin'
order by p.email;
