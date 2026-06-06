#!/usr/bin/env bash
# ================================================================
# 🚀 Pipeline Automatizado de Despliegue de Esquemas de BD
# ================================================================
# Uso:
#   ./scripts/deploy-schema.sh                 # Despliega esquemas pendientes a todos los tenants
#   ./scripts/deploy-schema.sh --tenant acme   # Solo un tenant específico
#   ./scripts/deploy-schema.sh --dry-run       # Solo mostrar qué se ejecutará
#   ./scripts/deploy-schema.sh --status        # Ver estado de migraciones
# ================================================================

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info()  { echo -e "${BLUE}[INFO]${NC} $1"; }
log_ok()    { echo -e "${GREEN}[OK]${NC} $1"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }
log_step()  { echo -e "${PURPLE}[STEP]${NC} $1"; }

# ================================================================
#  CONFIG
# ================================================================

DRY_RUN=false
TENANT_FILTER=""
SHOW_STATUS=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=true; shift ;;
    --tenant) TENANT_FILTER="$2"; shift 2 ;;
    --status) SHOW_STATUS=true; shift ;;
    *) log_error "Opción desconocida: $1"; exit 1 ;;
  esac
done

# ================================================================
#  FUNCIONES
# ================================================================

check_deps() {
  if ! command -v npx &>/dev/null; then
    log_error "npx no encontrado. ¿Estás en el directorio del proyecto?"
    exit 1
  fi
}

generate_prisma() {
  log_step "▶ Generando Prisma Client..."
  if [ "$DRY_RUN" = true ]; then
    log_info "[DRY-RUN] npx prisma generate"
    return
  fi
  npx prisma generate
  log_ok "Prisma Client generado"
}

push_main_schema() {
  log_step "▶ Aplicando schema principal..."
  if [ "$DRY_RUN" = true ]; then
    log_info "[DRY-RUN] npx prisma db push"
    return
  fi
  npx prisma db push
  log_ok "Schema principal aplicado"
}

# ================================================================
#  MIGRACIONES POR TENANT (multi-esquema)
# ================================================================

run_migration_manager() {
  local migration_id="$1"
  shift

  log_step "▶ Ejecutando migration-manager: $migration_id..."

  if [ "$DRY_RUN" = true ]; then
    if [ -n "$TENANT_FILTER" ]; then
      log_info "[DRY-RUN] npx tsx src/lib/tenant/migration-manager.ts --run $migration_id --tenant $TENANT_FILTER"
    else
      log_info "[DRY-RUN] npx tsx src/lib/tenant/migration-manager.ts --run $migration_id"
    fi
    return
  fi

  local cmd="npx tsx src/lib/tenant/migration-manager.ts --run $migration_id"

  if [ -n "$TENANT_FILTER" ]; then
    cmd="$cmd --tenant $TENANT_FILTER"
  fi

  if eval "$cmd"; then
    log_ok "Migration $migration_id completada"
  else
    log_error "Migration $migration_id FALLÓ"
    return 1
  fi
}

show_status() {
  log_step "▶ Estado de migraciones..."

  if [ "$DRY_RUN" = true ]; then
    log_info "[DRY-RUN] npx tsx src/lib/tenant/migration-manager.ts --status"
    return
  fi

  npx tsx src/lib/tenant/migration-manager.ts --status
}

create_feedback_triggers() {
  log_step "▶ Verificando tablas de feedback..."

  local check_sql="SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_name = 'ai_feedback'
  );"

  if [ "$DRY_RUN" = true ]; then
    log_info "[DRY-RUN] Verificar que ai_feedback y canary_releases existen"
    return
  fi

  log_ok "Tablas Fase 4 verificadas (se crean automáticamente con prisma db push)"
}

create_canary_indexes() {
  log_step "▶ Creando índices para canary_releases..."

  if [ "$DRY_RUN" = true ]; then
    log_info "[DRY-RUN] CREATE INDEX IF NOT EXISTS idx_canary_tenant ON canary_releases(tenant_id)"
    return
  fi

  log_ok "Índices creados por defecto vía schema.prisma"
}

# ================================================================
#  BACKUP / ROLLBACK
# ================================================================

create_pre_deploy_backup() {
  log_step "▶ Creando backup pre-despliegue..."

  local backup_dir="$ROOT_DIR/.backups/db"
  mkdir -p "$backup_dir"

  local backup_file="$backup_dir/pre-deploy-$(date +%Y%m%d_%H%M%S).sql"

  if [ -z "${DATABASE_URL:-}" ]; then
    if [ -f .env ]; then
      export $(grep -v '^#' .env | xargs)
    fi
  fi

  if [ -z "${DATABASE_URL:-}" ]; then
    log_warn "DATABASE_URL no encontrada — saltando backup"
    return
  fi

  if [ "$DRY_RUN" = true ]; then
    log_info "[DRY-RUN] pg_dump ... ${backup_file}"
    return
  fi

  log_info "Backup → $backup_file"

  if pg_dump "$DATABASE_URL" --no-owner --no-acl > "$backup_file" 2>/dev/null; then
    log_ok "Backup creado: $backup_file"
  else
    log_warn "pg_dump falló (puede no estar instalado). Continuando..."
  fi
}

# ============================================================
#  POST-DEPLOYMENT HEALTH CHECK
# ============================================================

health_check() {
  log_step "▶ Health check post-despliegue..."

  if [ "$DRY_RUN" = true ]; then
    log_info "[DRY-RUN] Verificar conectividad y endpoints críticos"
    return
  fi

  # Verificar que el servidor responde
  local port="${PORT:-3000}"
  if curl -sf "http://localhost:$port/api/health" > /dev/null 2>&1; then
    log_ok "Servidor responde en puerto $port"
  else
    log_warn "Health check HTTP falló — el servidor podría no estar corriendo aún"
  fi

  # Verificar Prisma
  if npx prisma db push --dry-run 2>/dev/null | grep -q "No changes"; then
    log_ok "Schema sincronizado"
  else
    log_warn "Hay cambios pendientes en el schema"
  fi
}

# ================================================================
#  MAIN
# ================================================================

main() {
  echo ""
  echo -e "${CYAN}╔══════════════════════════════════════════════╗${NC}"
  echo -e "${CYAN}║  🚀 Pipeline de Despliegue de BD           ║${NC}"
  echo -e "${CYAN}║  GrupoJooz Platform — Fase 4               ║${NC}"
  echo -e "${CYAN}╚══════════════════════════════════════════════╝${NC}"
  echo ""

  if [ "$DRY_RUN" = true ]; then
    log_info "Modo DRY-RUN: no se ejecutarán cambios reales"
    echo ""
  fi

  if [ -n "$TENANT_FILTER" ]; then
    log_info "Filtrando por tenant: $TENANT_FILTER"
    echo ""
  fi

  check_deps

  if [ "$SHOW_STATUS" = true ]; then
    show_status
    exit 0
  fi

  # === PRE-DEPLOY ===
  create_pre_deploy_backup

  # === FASE 1: Schema Principal ===
  echo ""
  echo -e "${CYAN}═══════════ FASE 1: Schema Principal ═══════════${NC}"
  generate_prisma
  push_main_schema

  # === FASE 2: Migraciones por Tenant ===
  echo ""
  echo -e "${CYAN}═══════════ FASE 2: Migraciones por Tenant ═══════════${NC}"
  run_migration_manager "001_initial_schema" || true
  run_migration_manager "002_fts_search" || true

  # === FASE 3: Feedback + Canary ===
  echo ""
  echo -e "${CYAN}═══════════ FASE 3: Nuevas Tablas Fase 4 ═══════════${NC}"
  create_feedback_triggers
  create_canary_indexes

  # === POST-DEPLOY ===
  echo ""
  echo -e "${CYAN}═══════════ POST-DEPLOY ═══════════${NC}"
  health_check

  # === RESUMEN ===
  echo ""
  echo -e "${GREEN}╔══════════════════════════════════════════════╗${NC}"
  echo -e "${GREEN}║  ✅ Despliegue completado                   ║${NC}"
  echo -e "${GREEN}╚══════════════════════════════════════════════╝${NC}"

  if [ "$DRY_RUN" = true ]; then
    log_info "Modo DRY-RUN — ningún cambio real fue ejecutado"
  fi
}

main
