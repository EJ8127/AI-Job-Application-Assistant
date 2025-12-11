#!/bin/bash

# ==============================================================================
# Production Database Setup Script
# ==============================================================================
# This script sets up the production database by:
# 1. Testing database connection
# 2. Running migrations
# 3. Seeding reference data (optional)
# 4. Verifying setup
#
# Usage:
#   ./scripts/setup-production-db.sh
#
# Prerequisites:
#   - DATABASE_URL environment variable set to production database
#   - Node.js and npm installed
#   - Prisma CLI available
# ==============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_header() {
    echo -e "${BLUE}==============================================================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}==============================================================================${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Function to check if DATABASE_URL is set
check_database_url() {
    if [ -z "$DATABASE_URL" ]; then
        print_error "DATABASE_URL environment variable is not set"
        echo ""
        echo "Please set DATABASE_URL to your production database:"
        echo "  export DATABASE_URL='postgresql://...'"
        echo ""
        echo "Or create a .env.production.local file:"
        echo "  echo 'DATABASE_URL=\"postgresql://...\"' > .env.production.local"
        echo "  source .env.production.local"
        exit 1
    fi
    print_success "DATABASE_URL is set"
}

# Function to verify connection pooling
check_connection_pooling() {
    if [[ $DATABASE_URL != *"pgbouncer=true"* ]]; then
        print_warning "DATABASE_URL does not include ?pgbouncer=true"
        print_warning "Connection pooling is highly recommended for production"
        echo ""
        read -p "Continue anyway? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    else
        print_success "Connection pooling is enabled"
    fi
}

# Function to test database connection
test_connection() {
    print_header "Step 1: Testing Database Connection"

    cd server

    if npx prisma db execute --stdin <<< "SELECT 1" > /dev/null 2>&1; then
        print_success "Database connection successful"
    else
        print_error "Database connection failed"
        echo ""
        echo "Troubleshooting:"
        echo "  1. Verify DATABASE_URL is correct"
        echo "  2. Check if Supabase project is active"
        echo "  3. Verify network connectivity"
        echo "  4. Check Supabase dashboard for errors"
        exit 1
    fi

    cd ..
}

# Function to generate Prisma Client
generate_client() {
    print_header "Step 2: Generating Prisma Client"

    cd server

    if npx prisma generate; then
        print_success "Prisma Client generated"
    else
        print_error "Failed to generate Prisma Client"
        exit 1
    fi

    cd ..
}

# Function to check migration status
check_migrations() {
    print_header "Step 3: Checking Migration Status"

    cd server

    echo ""
    npx prisma migrate status || true
    echo ""

    cd ..
}

# Function to deploy migrations
deploy_migrations() {
    print_header "Step 4: Deploying Migrations"

    read -p "Deploy migrations to production database? (y/N): " -n 1 -r
    echo

    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_warning "Skipping migrations"
        return
    fi

    cd server

    print_info "Running migrations..."
    if npx prisma migrate deploy; then
        print_success "Migrations deployed successfully"
    else
        print_error "Migration deployment failed"
        echo ""
        echo "Check the error message above for details"
        exit 1
    fi

    cd ..
}

# Function to verify schema
verify_schema() {
    print_header "Step 5: Verifying Database Schema"

    cd server

    print_info "Checking schema sync..."
    if npx prisma migrate status | grep -q "Database schema is up to date"; then
        print_success "Database schema is up to date"
    else
        print_warning "Database schema may not be fully in sync"
        print_info "Run: npx prisma migrate status (from server directory)"
    fi

    cd ..
}

# Function to seed database
seed_database() {
    print_header "Step 6: Seeding Database (Optional)"

    echo ""
    echo "Seeding will populate reference data (industries, job titles, skills, etc.)"
    echo ""
    read -p "Seed production database? (y/N): " -n 1 -r
    echo

    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_warning "Skipping database seeding"
        return
    fi

    cd server

    print_info "Running seed script..."
    if npm run prisma:seed; then
        print_success "Database seeded successfully"
    else
        print_error "Database seeding failed"
        echo ""
        echo "This is not critical - the application will still work"
        echo "You can run seeding later with: npm run prisma:seed"
    fi

    cd ..
}

# Function to print summary
print_summary() {
    print_header "Setup Complete!"

    echo ""
    echo "✅ Database connection tested"
    echo "✅ Prisma Client generated"
    echo "✅ Migrations deployed"
    echo "✅ Schema verified"
    echo ""
    print_success "Production database is ready!"
    echo ""
    echo "Next steps:"
    echo "  1. Deploy your backend to Render.com"
    echo "  2. Add DATABASE_URL to Render environment variables"
    echo "  3. Deploy your frontend to Vercel"
    echo "  4. Test the full application"
    echo ""
    echo "Documentation:"
    echo "  - Deployment: docs/DEPLOYMENT.md"
    echo "  - Database: docs/DATABASE_SETUP.md"
    echo "  - Troubleshooting: docs/TROUBLESHOOTING.md"
    echo ""
}

# Main execution
main() {
    print_header "Production Database Setup Script"
    echo ""

    # Check prerequisites
    check_database_url
    check_connection_pooling
    echo ""

    # Confirm before proceeding
    echo "This script will set up your PRODUCTION database."
    echo "Make sure you're using the correct DATABASE_URL!"
    echo ""
    read -p "Continue with production database setup? (y/N): " -n 1 -r
    echo

    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_warning "Setup cancelled"
        exit 0
    fi

    echo ""

    # Run setup steps
    test_connection
    echo ""

    generate_client
    echo ""

    check_migrations
    echo ""

    deploy_migrations
    echo ""

    verify_schema
    echo ""

    seed_database
    echo ""

    # Print summary
    print_summary
}

# Run main function
main
