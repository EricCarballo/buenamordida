CREATE TABLE "bitacora" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL,
	"usuario_id" uuid,
	"nombre" text,
	"accion" text NOT NULL,
	"detalle" jsonb,
	"ip" text,
	"user_agent" text
);
--> statement-breakpoint
CREATE TABLE "codigos_recuperacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"hash" text NOT NULL,
	"usado_en" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "intentos_login" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"clave" text NOT NULL,
	"exito" boolean NOT NULL,
	"creado" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesiones" (
	"id" text PRIMARY KEY NOT NULL,
	"id_publico" uuid DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"estado" text NOT NULL,
	"csrf" text NOT NULL,
	"creada" timestamp with time zone DEFAULT now() NOT NULL,
	"ultima_actividad" timestamp with time zone DEFAULT now() NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"ip" text,
	"user_agent" text,
	"intentos_2fa" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "sesiones_id_publico_unique" UNIQUE("id_publico"),
	CONSTRAINT "sesiones_estado_valido" CHECK ("sesiones"."estado" in ('pendiente_2fa', 'activa'))
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"rol" text NOT NULL,
	"hash_contrasena" text NOT NULL,
	"totp_secreto" text NOT NULL,
	"totp_ultimo_paso" bigint DEFAULT 0 NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"creado" timestamp with time zone DEFAULT now() NOT NULL,
	"contrasena_cambiada" timestamp with time zone DEFAULT now() NOT NULL,
	"ultimo_acceso" timestamp with time zone,
	"ultimo_acceso_ip" text,
	CONSTRAINT "usuarios_nombre_unique" UNIQUE("nombre"),
	CONSTRAINT "usuarios_rol_valido" CHECK ("usuarios"."rol" in ('owner', 'editor'))
);
--> statement-breakpoint
ALTER TABLE "codigos_recuperacion" ADD CONSTRAINT "codigos_recuperacion_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bitacora_fecha_idx" ON "bitacora" USING btree ("fecha");--> statement-breakpoint
CREATE INDEX "bitacora_accion_idx" ON "bitacora" USING btree ("accion");--> statement-breakpoint
CREATE INDEX "codigos_usuario_idx" ON "codigos_recuperacion" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "intentos_clave_fecha_idx" ON "intentos_login" USING btree ("clave","creado");--> statement-breakpoint
CREATE INDEX "sesiones_usuario_idx" ON "sesiones" USING btree ("usuario_id");