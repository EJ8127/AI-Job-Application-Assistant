#!/bin/bash
# ==============================================================================
# Environment Variable Sync Script
# ==============================================================================
# Syncs environment variables from root .env files to server and web projects
#
# Usage:
#   npm run sync:env development
#   npm run sync:env staging
#   npm run sync:env production
#
# This script:
#   1. Reads from root .env.[environment] file
#   2. Extracts backend variables (non NEXT_PUBLIC_) → server/.env
#   3. Extracts frontend variables (NEXT_PUBLIC_) → web/.env.local
# ==============================================================================

set -e  # Exit on error

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Get environment argument
ENV=$1

# Validate argument
if [ -z "$ENV" ]; then
  echo -e "${RED}❌ Error: Environment not specified${NC}"
  echo ""
  echo "Usage: npm run sync:env [environment]"
  echo ""
  echo "Available environments:"
  echo "  development  - Local development"
  echo "  staging      - Staging environment"
  echo "  production   - Production environment"
  echo ""
  echo "Example:"
  echo "  npm run sync:env development"
  exit 1
fi

# Validate environment value
if [[ ! "$ENV" =~ ^(development|staging|production)$ ]]; then
  echo -e "${RED}❌ Error: Invalid environment '$ENV'${NC}"
  echo ""
  echo "Valid environments: development, staging, production"
  exit 1
fi

ROOT_ENV=".env.$ENV"

# Check if root env file exists
if [ ! -f "$ROOT_ENV" ]; then
  echo -e "${RED}❌ Error: $ROOT_ENV not found${NC}"
  echo ""
  echo "Make sure you have created the $ROOT_ENV file in the root directory"
  exit 1
fi

echo "================================================================="
echo "🔄 Syncing Environment: $ENV"
echo "================================================================="
echo ""

# Create server/.env
echo "📦 Backend (server/.env)..."
grep -v "^#" "$ROOT_ENV" | grep -v "^$" | grep -v "^NEXT_PUBLIC_" > server/.env || true

# Count backend variables
BACKEND_COUNT=$(wc -l < server/.env | tr -d ' ')
echo -e "${GREEN}✅ Synced $BACKEND_COUNT backend variables to server/.env${NC}"

# Create web/.env.local
echo ""
echo "🌐 Frontend (web/.env.local)..."
{
  echo "# Auto-generated from $ROOT_ENV on $(date)"
  echo "# DO NOT EDIT MANUALLY - Run 'npm run sync:env $ENV' to update"
  echo ""
  grep -v "^#" "$ROOT_ENV" | grep -E "^(NEXT_PUBLIC_|LINKEDIN_CLIENT_ID|LINKEDIN_CLIENT_SECRET)" || true
} > web/.env.local

# Count frontend variables
FRONTEND_COUNT=$(grep -cE "^(NEXT_PUBLIC_|LINKEDIN_CLIENT_ID|LINKEDIN_CLIENT_SECRET)" web/.env.local || echo "0")
echo -e "${GREEN}✅ Synced $FRONTEND_COUNT frontend variables to web/.env.local${NC}"

echo ""
echo "================================================================="
echo -e "${GREEN}✅ Environment sync complete!${NC}"
echo "================================================================="
echo ""
echo "Environment: $ENV"
echo "Backend:  server/.env ($BACKEND_COUNT variables)"
echo "Frontend: web/.env.local ($FRONTEND_COUNT variables)"
echo ""
echo "Next steps:"
echo "  1. Review server/.env to ensure all values are correct"
echo "  2. Review web/.env.local to ensure all values are correct"
echo "  3. Start your servers:"
echo "     - Backend:  npm run dev:backend"
echo "     - Frontend: npm run dev:frontend"
echo ""
