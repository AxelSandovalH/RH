-- Va sola y antes de 0009: Postgres no deja usar un valor nuevo en la misma transacción.
alter type estatus_solicitud add value if not exists 'en_espera';
