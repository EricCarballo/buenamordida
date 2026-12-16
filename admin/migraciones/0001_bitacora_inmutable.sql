-- La bitácora solo admite INSERT: cualquier UPDATE, DELETE o TRUNCATE falla, venga de la app,
-- de la CLI o de una consola SQL. Para corregir algo se agrega una entrada nueva.
CREATE OR REPLACE FUNCTION bitacora_solo_insertar() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'La bitacora es inmutable: % no esta permitido', TG_OP;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER bitacora_sin_cambios
  BEFORE UPDATE OR DELETE ON "bitacora"
  FOR EACH ROW EXECUTE FUNCTION bitacora_solo_insertar();
--> statement-breakpoint
CREATE TRIGGER bitacora_sin_vaciar
  BEFORE TRUNCATE ON "bitacora"
  FOR EACH STATEMENT EXECUTE FUNCTION bitacora_solo_insertar();
