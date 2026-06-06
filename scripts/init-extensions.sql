-- ============================================================
-- Inicialización de extensiones PostgreSQL para Grupo Jooz
-- Este script se ejecuta automáticamente al crear el contenedor
-- ============================================================

-- Habilitar extensiones necesarias
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gin;

-- Configuraciones de rendimiento para pgvector
-- Estas configuraciones pueden ajustarse según el hardware disponible
ALTER SYSTEM SET shared_preload_libraries = 'vector';
ALTER SYSTEM SET max_parallel_workers_per_gather = 4;
ALTER SYSTEM SET work_mem = '256MB';
ALTER SYSTEM SET maintenance_work_mem = '1GB';
ALTER SYSTEM SET effective_cache_size = '4GB';
ALTER SYSTEM SET random_page_cost = 1.1;

-- Crear esquemas por defecto si no existen
-- El esquema 'public' ya existe por defecto
-- Los esquemas de tenants se crean dinámicamente via Prisma

-- Índice GIN para búsquedas de texto completo en español
-- Se usará en migraciones posteriores para document_chunks y chat_messages

-- Función helper para búsqueda híbrida (vector + FTS)
-- Esta función se puede usar en consultas raw si es necesario
CREATE OR REPLACE FUNCTION hybrid_search(
    query_embedding vector(1536),
    query_text text,
    target_schema regnamespace,
    match_threshold float DEFAULT 0.7,
    match_count int DEFAULT 10
)
RETURNS TABLE (
    id text,
    content text,
    metadata jsonb,
    similarity float,
    rank float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY EXECUTE format(
        '
        WITH vector_results AS (
            SELECT
                id,
                content,
                metadata,
                1 - (embedding <=> $1) as similarity
            FROM %I.document_chunks
            WHERE embedding IS NOT NULL
            AND 1 - (embedding <=> $1) > $2
        ),
        fts_results AS (
            SELECT
                id,
                content,
                metadata,
                ts_rank_cd(search_vector, plainto_tsquery($3)) as rank
            FROM %I.document_chunks
            WHERE search_vector @@ plainto_tsquery($3)
        ),
        combined AS (
            SELECT
                COALESCE(v.id, f.id) as id,
                COALESCE(v.content, f.content) as content,
                COALESCE(v.metadata, f.metadata) as metadata,
                COALESCE(v.similarity, 0) as similarity,
                COALESCE(f.rank, 0) as rank
            FROM vector_results v
            FULL OUTER JOIN fts_results f ON v.id = f.id
        )
        SELECT id, content, metadata, similarity, rank
        FROM combined
        ORDER BY (similarity * 0.7 + rank * 0.3) DESC
        LIMIT $4
        ',
        target_schema,
        target_schema
    )
    USING query_embedding, match_threshold, query_text, match_count;
END;
$$;

-- Comentario: Esta función requiere que las tablas tengan:
-- 1. Columna 'embedding' de tipo vector(1536)
-- 2. Columna 'search_vector' de tipo tsvector con índice GIN
-- 3. Estar en el esquema del tenant correspondiente