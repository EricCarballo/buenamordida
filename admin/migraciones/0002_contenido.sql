CREATE TABLE "contenido_borradores" (
	"clave" text PRIMARY KEY NOT NULL,
	"datos" jsonb NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"actualizado" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_por" uuid
);
--> statement-breakpoint
CREATE TABLE "publicaciones" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"creada" timestamp with time zone DEFAULT now() NOT NULL,
	"usuario_id" uuid,
	"nombre" text,
	"nota" text,
	"datos" jsonb NOT NULL,
	"version_consentimiento" integer NOT NULL,
	"restaurada_de" bigint,
	CONSTRAINT "publicaciones_version_valida" CHECK ("publicaciones"."version_consentimiento" >= 1)
);
--> statement-breakpoint
ALTER TABLE "contenido_borradores" ADD CONSTRAINT "contenido_borradores_actualizado_por_usuarios_id_fk" FOREIGN KEY ("actualizado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;