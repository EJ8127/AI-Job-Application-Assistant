-- Manual migration for BLS salary benchmarks feature
-- Run this before doing `npx prisma db push`

BEGIN;

-- Step 1: Add new columns to salary_market_benchmarks
ALTER TABLE salary_market_benchmarks
ADD COLUMN IF NOT EXISTS soc_code VARCHAR(10),
ADD COLUMN IF NOT EXISTS soc_title VARCHAR(255),
ADD COLUMN IF NOT EXISTS metro_area_code VARCHAR(10),
ADD COLUMN IF NOT EXISTS metro_area_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS data_year INTEGER,
ADD COLUMN IF NOT EXISTS employment_count INTEGER;

-- Step 2: Drop old unique constraint (this will also drop its index)
ALTER TABLE salary_market_benchmarks
DROP CONSTRAINT IF EXISTS salary_market_benchmarks_industry_role_level_location_city__key;

-- Step 3: Drop old columns (if you want to clean them up)
-- ALTER TABLE salary_market_benchmarks DROP COLUMN IF EXISTS currency;
-- ALTER TABLE salary_market_benchmarks DROP COLUMN IF EXISTS data_source;
-- Commented out - keep them for now to preserve data

-- Step 4: Create new indexes
CREATE INDEX IF NOT EXISTS idx_salary_benchmarks_soc_code
ON salary_market_benchmarks(soc_code);

CREATE INDEX IF NOT EXISTS idx_salary_benchmarks_metro_area
ON salary_market_benchmarks(metro_area_code);

-- Step 5: Create new unique constraint (Prisma will handle this on next db push)
-- This will be created by Prisma automatically

-- Step 6: Create new soc_code_mappings table
CREATE TABLE IF NOT EXISTS soc_code_mappings (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    job_title VARCHAR(255) NOT NULL,
    normalized_title VARCHAR(255) NOT NULL UNIQUE,
    soc_code VARCHAR(10) NOT NULL,
    soc_title VARCHAR(255) NOT NULL,
    confidence DECIMAL(3, 2),
    mapping_source VARCHAR(50) DEFAULT 'gemini' NOT NULL,
    usage_count INTEGER DEFAULT 1 NOT NULL,
    created_at TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for soc_code_mappings
CREATE INDEX IF NOT EXISTS idx_soc_mapping_job_title
ON soc_code_mappings(job_title);

CREATE INDEX IF NOT EXISTS idx_soc_mapping_soc_code
ON soc_code_mappings(soc_code);

COMMIT;
