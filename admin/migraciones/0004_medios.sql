CREATE TABLE "medios" (
	"id" uuid PRIMARY KEY NOT NULL,
	"archivo" text NOT NULL,
	"nombre" text NOT NULL,
	"ancho" integer NOT NULL,
	"alto" integer NOT NULL,
	"bytes" integer NOT NULL,
	"creado" timestamp with time zone DEFAULT now() NOT NULL,
	"subido_por" uuid,
	CONSTRAINT "medios_archivo_unique" UNIQUE("archivo"),
	CONSTRAINT "medios_medidas_validas" CHECK ("medios"."ancho" between 1 and 1600 and "medios"."alto" between 1 and 16000 and "medios"."bytes" between 1 and 5242880)
);
--> statement-breakpoint
ALTER TABLE "medios" ADD CONSTRAINT "medios_subido_por_usuarios_id_fk" FOREIGN KEY ("subido_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "medios_creado_idx" ON "medios" USING btree ("creado");