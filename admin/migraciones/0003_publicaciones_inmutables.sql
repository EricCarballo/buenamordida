-- Las publicaciones son el historial del sitio: solo admiten INSERT. "Restaurar" crea una nueva
-- con el contenido de la anterior, así nunca se pierde qué estuvo publicado y cuándo.
CREATE OR REPLACE FUNCTION publicaciones_solo_insertar() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Las publicaciones son inmutables: % no esta permitido', TG_OP;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER publicaciones_sin_cambios
  BEFORE UPDATE OR DELETE ON "publicaciones"
  FOR EACH ROW EXECUTE FUNCTION publicaciones_solo_insertar();
--> statement-breakpoint
CREATE TRIGGER publicaciones_sin_vaciar
  BEFORE TRUNCATE ON "publicaciones"
  FOR EACH STATEMENT EXECUTE FUNCTION publicaciones_solo_insertar();
