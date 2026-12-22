-- ============================================================================
-- Observatorio de Salud Mental y Bienestar — Grupo Ruralmente S.A.S. BIC
-- Esquema PostgreSQL.
--
-- IMPORTANTE: este archivo NO contiene datos de ejemplo ni semillas.
-- Cree las sedes y cargue las evaluaciones reales desde sus sistemas;
-- hasta entonces la API responde connected:false / valores en 0 y el
-- tablero muestra los estados vacíos del diseño, sin romperse.
--
-- Uso:  psql "$DATABASE_URL" -f database/schema.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Sedes y territorios (fincas, empresas, alcaldías, ONG...)
-- `foco`: 'productividad' (Bienestar para la Productividad)
--         'comunidad'     (Desarrollo Rural Comunitario)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sedes_territorios (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre     TEXT NOT NULL,
    tipo       TEXT NOT NULL DEFAULT 'finca'
               CHECK (tipo IN ('finca', 'empresa', 'territorio', 'comunidad', 'otro')),
    foco       TEXT NOT NULL CHECK (foco IN ('productividad', 'comunidad')),
    activa     BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (nombre, foco)
);

-- ----------------------------------------------------------------------------
-- Evaluaciones de bienestar (una por persona evaluada y corte)
-- El tablero solo trabaja con `codigo_anonimo`: nunca guarde nombres aquí.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluaciones_bienestar (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_anonimo      TEXT NOT NULL,
    sede_id             UUID NOT NULL REFERENCES sedes_territorios (id) ON DELETE RESTRICT,
    foco                TEXT NOT NULL CHECK (foco IN ('productividad', 'comunidad')),
    fecha_evaluacion    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    estado_emocional    TEXT NOT NULL CHECK (estado_emocional IN
                            ('estable', 'seguimiento_preventivo', 'atencion_prioritaria')),
    indice_salud_mental NUMERIC(5, 2) CHECK (indice_salud_mental >= 0 AND indice_salud_mental <= 100),
    dimension_principal TEXT,
    nivel_riesgo        TEXT CHECK (nivel_riesgo IS NULL OR nivel_riesgo IN
                            ('bajo', 'medio', 'alto', 'critico')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_evaluaciones_fecha
    ON evaluaciones_bienestar (fecha_evaluacion DESC);
CREATE INDEX IF NOT EXISTS idx_evaluaciones_foco_estado
    ON evaluaciones_bienestar (foco, estado_emocional);
CREATE INDEX IF NOT EXISTS idx_evaluaciones_sede
    ON evaluaciones_bienestar (sede_id);

-- ----------------------------------------------------------------------------
-- Puntaje por dimensión de cada evaluación (0-100).
-- Dimensiones del tablero:
--   carga_mental, agotamiento, descanso, clima_apoyo, motivacion
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluacion_dimensiones (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evaluacion_id UUID NOT NULL REFERENCES evaluaciones_bienestar (id) ON DELETE CASCADE,
    dimension     TEXT NOT NULL CHECK (dimension IN
                        ('carga_mental', 'agotamiento', 'descanso', 'clima_apoyo', 'motivacion')),
    puntaje       NUMERIC(5, 2) NOT NULL CHECK (puntaje >= 0 AND puntaje <= 100),
    UNIQUE (evaluacion_id, dimension)
);

CREATE INDEX IF NOT EXISTS idx_dimensiones_evaluacion
    ON evaluacion_dimensiones (evaluacion_id);

-- ----------------------------------------------------------------------------
-- Casos de seguimiento y rutas de cuidado (tabla inferior del tablero).
-- Se alimenta con POST /api/observatorio/casos.
-- `sede_nombre` es una foto del nombre al momento del registro, para que el
-- listado anonimizado siga funcionando aunque la sede se renombre.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS casos_seguimiento (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_anonimo      TEXT NOT NULL,
    -- Nombre de la persona SOLO si el equipo lo tiene registrado para el
    -- acompañamiento directo (uso interno). El tablero prioriza siempre el
    -- código anónimo; nunca cargue nombres sin necesidad operativa.
    nombre              TEXT,
    -- Datos de contacto opcionales: solo si existen se muestran en la UI los
    -- accesos directos de WhatsApp / Llamar / Correo.
    telefono            TEXT,
    correo              TEXT,
    sede_id             UUID REFERENCES sedes_territorios (id) ON DELETE SET NULL,
    sede_nombre         TEXT,
    foco                TEXT NOT NULL DEFAULT 'productividad'
                        CHECK (foco IN ('productividad', 'comunidad')),
    dimension_principal TEXT,
    nivel_riesgo        TEXT,
    ruta_cuidado        TEXT NOT NULL,
    estado_emocional    TEXT CHECK (estado_emocional IS NULL OR estado_emocional IN
                            ('estable', 'seguimiento_preventivo', 'atencion_prioritaria')),
    -- Estado de la gestión del equipo psicosocial (ver `acompanamientos`).
    estado_gestion      TEXT NOT NULL DEFAULT 'sin_contactar'
                        CHECK (estado_gestion IN
                            ('sin_contactar', 'en_seguimiento', 'derivado', 'cerrado')),
    fecha_registro      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Migración para bases creadas con la versión anterior del esquema:
-- agrega las columnas de acompañamiento sin borrar datos existentes.
ALTER TABLE casos_seguimiento ADD COLUMN IF NOT EXISTS nombre   TEXT;
ALTER TABLE casos_seguimiento ADD COLUMN IF NOT EXISTS telefono TEXT;
ALTER TABLE casos_seguimiento ADD COLUMN IF NOT EXISTS correo   TEXT;
ALTER TABLE casos_seguimiento
    ADD COLUMN IF NOT EXISTS estado_gestion TEXT NOT NULL DEFAULT 'sin_contactar'
    CHECK (estado_gestion IN ('sin_contactar', 'en_seguimiento', 'derivado', 'cerrado'));

CREATE INDEX IF NOT EXISTS idx_casos_fecha
    ON casos_seguimiento (fecha_registro DESC);
CREATE INDEX IF NOT EXISTS idx_casos_codigo
    ON casos_seguimiento (codigo_anonimo);
CREATE INDEX IF NOT EXISTS idx_casos_estado_gestion
    ON casos_seguimiento (estado_gestion);
CREATE INDEX IF NOT EXISTS idx_casos_estado_emocional
    ON casos_seguimiento (estado_emocional);

-- ----------------------------------------------------------------------------
-- Gestiones de acompañamiento personalizado (historial por caso).
-- Cada fila es una gestión registrada por el equipo psicosocial desde la
-- sección "Acompañamiento Personalizado"; al crearla, la API actualiza en la
-- misma transacción `casos_seguimiento.estado_gestion`.
--   canal:          'whatsapp' | 'llamada' | 'correo' | 'presencial'
--   estado_gestion: 'sin_contactar' | 'en_seguimiento' | 'derivado' | 'cerrado'
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS acompanamientos (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    caso_id        UUID NOT NULL REFERENCES casos_seguimiento (id) ON DELETE CASCADE,
    canal          TEXT NOT NULL CHECK (canal IN ('whatsapp', 'llamada', 'correo', 'presencial')),
    estado_gestion TEXT NOT NULL CHECK (estado_gestion IN
                        ('sin_contactar', 'en_seguimiento', 'derivado', 'cerrado')),
    responsable    TEXT,
    notas          TEXT,
    proxima_fecha  DATE,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_acompanamientos_caso
    ON acompanamientos (caso_id, creado_en DESC);
