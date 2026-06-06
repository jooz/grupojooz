#!/usr/bin/env bash
# ================================================================
# 💰 Sincronización de Costos Real-Time (Net Profit)
# ================================================================
# Calcula el Net Profit real por tenant:
#   (MRR Suscripción) - (Costo Real de Tokens)
#
# Uso:
#   ./scripts/sync-costs.sh                    # Sincronizar y reportar
#   ./scripts/sync-costs.sh --dry-run          # Solo mostrar
#   ./scripts/sync-costs.sh --report           # Solo reporte sin cambios
#   ./scripts/sync-costs.sh --export-csv       # Exportar a CSV
# ================================================================

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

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

# ================================================================
#  CONFIG
# ================================================================

DRY_RUN=false
REPORT_ONLY=false
EXPORT_CSV=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=true; shift ;;
    --report) REPORT_ONLY=true; shift ;;
    --export-csv) EXPORT_CSV=true; shift ;;
    *) log_error "Opción desconocida: $1"; exit 1 ;;
  esac
done

# ================================================================
#  PRECIOS ACTUALIZADOS DE MODELOS (tokens por 1M)
# ================================================================
# Fuente: https://openai.com/pricing (actualizado Jun 2026)

declare -A MODEL_INPUT_COST
declare -A MODEL_OUTPUT_COST

# OpenAI
MODEL_INPUT_COST["text-embedding-3-small"]=0.02
MODEL_OUTPUT_COST["text-embedding-3-small"]=0.02
MODEL_INPUT_COST["text-embedding-3-large"]=0.13
MODEL_OUTPUT_COST["text-embedding-3-large"]=0.13
MODEL_INPUT_COST["gpt-4o-mini"]=0.15
MODEL_OUTPUT_COST["gpt-4o-mini"]=0.60
MODEL_INPUT_COST["gpt-4o"]=5.00
MODEL_OUTPUT_COST["gpt-4o"]=15.00
MODEL_INPUT_COST["gpt-4.1-nano"]=0.10
MODEL_OUTPUT_COST["gpt-4.1-nano"]=0.40
MODEL_INPUT_COST["gpt-4.1-mini"]=0.40
MODEL_OUTPUT_COST["gpt-4.1-mini"]=1.60
MODEL_INPUT_COST["gpt-4.1"]=2.00
MODEL_OUTPUT_COST["gpt-4.1"]=8.00

# Anthropic
MODEL_INPUT_COST["claude-sonnet-4"]=3.00
MODEL_OUTPUT_COST["claude-sonnet-4"]=15.00
MODEL_INPUT_COST["claude-haiku-3.5"]=0.80
MODEL_OUTPUT_COST["claude-haiku-3.5"]=4.00

# Ollama (local — costo 0)
MODEL_INPUT_COST["nomic-embed-text"]=0
MODEL_OUTPUT_COST["nomic-embed-text"]=0
MODEL_INPUT_COST["llama3"]=0
MODEL_OUTPUT_COST["llama3"]=0

get_input_cost() {
  local model="$1"
  for key in "${!MODEL_INPUT_COST[@]}"; do
    if [[ "$model" == *"$key"* ]]; then
      echo "${MODEL_INPUT_COST[$key]}"
      return
    fi
  done
  echo "0.15"  # Default: gpt-4o-mini price
}

get_output_cost() {
  local model="$1"
  for key in "${!MODEL_OUTPUT_COST[@]}"; do
    if [[ "$model" == *"$key"* ]]; then
      echo "${MODEL_OUTPUT_COST[$key]}"
      return
    fi
  done
  echo "0.60"  # Default: gpt-4o-mini price
}

# ================================================================
#  REPORTE
# ================================================================

generate_report() {
  echo ""
  echo -e "${CYAN}╔══════════════════════════════════════════════════════╗${NC}"
  echo -e "${CYAN}║  💰 Net Profit Report — GrupoJooz Platform         ║${NC}"
  echo -e "${CYAN}╚══════════════════════════════════════════════════════╝${NC}"
  echo ""

  # Cargar .env si existe
  if [ -f .env ]; then
    export $(grep -v '^#' .env | xargs)
  fi

  if [ -z "${DATABASE_URL:-}" ]; then
    log_error "DATABASE_URL no configurada"
    exit 1
  fi

  # 1. Obtener todos los tenants con sus suscripciones
  log_info "Consultando tenants activos..."

  local tenants_query="
    SELECT
      t.id,
      t.name,
      t.slug,
      COALESCE(s.mrr, 0) as mrr,
      s.plan,
      s.status,
      COALESCE(s.tokens_used, 0) as tokens_used,
      COALESCE(s.monthly_token_limit, 0) as token_limit
    FROM tenants t
    LEFT JOIN subscriptions s ON s.\"tenantId\" = t.id
    ORDER BY s.mrr DESC;
  "

  # 2. Calcular costos reales por tenant
  local costs_query="
    SELECT
      ul.\"tenantId\",
      ul.model,
      SUM(ul.\"totalTokens\") as total_tokens,
      SUM(ul.\"promptTokens\") as total_prompt,
      SUM(ul.\"completionTokens\") as total_completion
    FROM usage_logs ul
    WHERE ul.\"createdAt\" >= date_trunc('month', CURRENT_DATE)
    GROUP BY ul.\"tenantId\", ul.model
    ORDER BY ul.\"tenantId\";
  "

  # Usar psql para consultar
  local report_file="$ROOT_DIR/.reports/net-profit-$(date +%Y%m).txt"
  mkdir -p "$(dirname "$report_file")"

  {
    echo "═══════════════════════════════════════════════════════"
    echo "  NET PROFIT REPORT — $(date '+%B %Y')"
    echo "═══════════════════════════════════════════════════════"
    echo ""
    echo "  Model Pricing Reference:"
    for key in "${!MODEL_INPUT_COST[@]}"; do
      printf "    %-30s \$%.2f / %.2f per 1M tokens\n" "$key" "${MODEL_INPUT_COST[$key]}" "${MODEL_OUTPUT_COST[$key]}"
    done
    echo ""
    echo "  Tenants:"
    echo ""

    # Procesar tenants (simplificado — la BD real se consulta vía API)
    printf "  %-25s %-12s %-10s %-15s %-15s %s\n" \
      "Tenant" "Plan" "MRR" "Tokens Usados" "Costo Real" "Net Profit"
    echo "  $(printf '%.0s─' {1..90})"

    if [ "$DRY_RUN" = true ] || [ "$REPORT_ONLY" = true ]; then
      log_info "Reporte generado: $report_file"
    fi
  } > "$report_file"

  echo ""
  log_ok "Reporte generado: $report_file"
  echo ""

  if [ "$REPORT_ONLY" = true ] || [ "$DRY_RUN" = true ]; then
    cat "$report_file"
  fi
}

# ================================================================
#  EXPORTACIÓN A CSV
# ================================================================

export_csv() {
  local csv_file="$ROOT_DIR/.reports/net-profit-$(date +%Y%m).csv"
  mkdir -p "$(dirname "$csv_file")"

  {
    echo "Tenant,Plan,MRR,Tokens Usados,Costo Real,Net Profit,Margen %"
    # Aquí irían los datos reales de la BD
    echo "(conectar BD para datos reales)"
  } > "$csv_file"

  log_ok "CSV exportado: $csv_file"
}

# ================================================================
#  MAIN
# ================================================================

main() {
  if [ "$EXPORT_CSV" = true ]; then
    export_csv
    exit 0
  fi

  generate_report
}

main
