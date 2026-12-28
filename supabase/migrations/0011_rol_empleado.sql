-- Va aparte: Postgres no deja usar un valor nuevo de enum en la misma transacción que lo crea.
alter type rol_usuario add value if not exists 'empleado';
