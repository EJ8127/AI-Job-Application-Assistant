/**
 * Feature Flags Configuration
 *
 * Centralized feature flag management for gradual rollout and A/B testing.
 * Feature flags allow you to enable/disable features per environment without code changes.
 *
 * Usage:
 *   import { featureFlags, isFeatureEnabled } from './config/featureFlags';
 *
 *   if (isFeatureEnabled('AI_RESUME_ANALYSIS')) {
 *     // Execute feature code
 *   }
 */

import { env } from './environment';

/**
 * Available feature flags
 */
export enum FeatureFlag {
  AI_RESUME_ANALYSIS = 'AI_RESUME_ANALYSIS',
  TEAM_COLLABORATION = 'TEAM_COLLABORATION',
  EMAIL_TRACKING = 'EMAIL_TRACKING',
  GITHUB_INTEGRATION = 'GITHUB_INTEGRATION',
  LINKEDIN_INTEGRATION = 'LINKEDIN_INTEGRATION',
  ADVANCED_ANALYTICS = 'ADVANCED_ANALYTICS',
  APPLICATION_QUALITY_SCORING = 'APPLICATION_QUALITY_SCORING',
}

/**
 * Feature flag configuration interface
 */
interface FeatureFlagConfig {
  enabled: boolean;
  description: string;
  requiresApiKey?: string[]; // Optional: API keys required for this feature
}

/**
 * Feature flags configuration map
 */
const featureFlagsConfig: Record<FeatureFlag, FeatureFlagConfig> = {
  [FeatureFlag.AI_RESUME_ANALYSIS]: {
    enabled: env.FEATURE_AI_RESUME_ANALYSIS,
    description: 'AI-powered resume analysis and scoring',
    requiresApiKey: ['OPENAI_API_KEY', 'GOOGLE_GEMINI_API_KEY'],
  },
  [FeatureFlag.TEAM_COLLABORATION]: {
    enabled: env.FEATURE_TEAM_COLLABORATION,
    description: 'Team collaboration features including shared jobs and mentorship',
  },
  [FeatureFlag.EMAIL_TRACKING]: {
    enabled: env.FEATURE_EMAIL_TRACKING,
    description: 'Email tracking and Gmail integration',
    requiresApiKey: ['EMAIL_USER', 'EMAIL_PASSWORD'],
  },
  [FeatureFlag.GITHUB_INTEGRATION]: {
    enabled: env.FEATURE_GITHUB_INTEGRATION,
    description: 'GitHub repository integration and analysis',
  },
  [FeatureFlag.LINKEDIN_INTEGRATION]: {
    enabled: env.FEATURE_LINKEDIN_INTEGRATION,
    description: 'LinkedIn OAuth and profile import',
    requiresApiKey: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
  },
  [FeatureFlag.ADVANCED_ANALYTICS]: {
    enabled: env.FEATURE_ADVANCED_ANALYTICS,
    description: 'Advanced analytics and insights dashboard',
  },
  [FeatureFlag.APPLICATION_QUALITY_SCORING]: {
    enabled: env.FEATURE_APPLICATION_QUALITY_SCORING,
    description: 'AI-powered application quality analysis and recommendations',
    requiresApiKey: ['OPENAI_API_KEY', 'GOOGLE_GEMINI_API_KEY'],
  },
};

/**
 * Check if a feature is enabled
 *
 * @param flag - Feature flag to check
 * @returns true if feature is enabled and all required API keys are present
 */
export function isFeatureEnabled(flag: FeatureFlag): boolean {
  const config = featureFlagsConfig[flag];

  if (!config) {
    console.warn(`Unknown feature flag: ${flag}`);
    return false;
  }

  // Check if feature is enabled
  if (!config.enabled) {
    return false;
  }

  // Check if required API keys are present
  if (config.requiresApiKey && config.requiresApiKey.length > 0) {
    // At least one of the required API keys must be present
    const hasRequiredKey = config.requiresApiKey.some((key) => {
      const value = process.env[key];
      return value && value.length > 0;
    });

    if (!hasRequiredKey) {
      console.warn(
        `Feature ${flag} is enabled but missing required API keys: ${config.requiresApiKey.join(' or ')}`
      );
      return false;
    }
  }

  return true;
}

/**
 * Get all enabled features
 *
 * @returns Array of enabled feature flags
 */
export function getEnabledFeatures(): FeatureFlag[] {
  return Object.values(FeatureFlag).filter(isFeatureEnabled);
}

/**
 * Get feature flag configuration
 *
 * @param flag - Feature flag to get config for
 * @returns Feature flag configuration or undefined
 */
export function getFeatureConfig(flag: FeatureFlag): FeatureFlagConfig | undefined {
  return featureFlagsConfig[flag];
}

/**
 * Get all feature flags with their status
 *
 * @returns Object with all feature flags and their enabled status
 */
export function getAllFeatureFlags(): Record<FeatureFlag, boolean> {
  const flags: Record<string, boolean> = {};

  Object.values(FeatureFlag).forEach((flag) => {
    flags[flag] = isFeatureEnabled(flag);
  });

  return flags as Record<FeatureFlag, boolean>;
}

/**
 * Export feature flags configuration for external use
 */
export const featureFlags = {
  isEnabled: isFeatureEnabled,
  getEnabled: getEnabledFeatures,
  getConfig: getFeatureConfig,
  getAll: getAllFeatureFlags,
};

// Log enabled features on startup (development only)
if (env.NODE_ENV === 'development') {
  const enabledFeatures = getEnabledFeatures();
  console.log('='.repeat(80));
  console.log('ENABLED FEATURES:');
  console.log('='.repeat(80));

  if (enabledFeatures.length === 0) {
    console.log('No features enabled');
  } else {
    enabledFeatures.forEach((flag) => {
      const config = getFeatureConfig(flag);
      console.log(`✓ ${flag}: ${config?.description}`);
    });
  }

  console.log('='.repeat(80));

  // Warn about disabled features
  const disabledFeatures = Object.values(FeatureFlag).filter((flag) => !isFeatureEnabled(flag));
  if (disabledFeatures.length > 0) {
    console.log('DISABLED FEATURES:');
    disabledFeatures.forEach((flag) => {
      const config = getFeatureConfig(flag);
      console.log(`✗ ${flag}: ${config?.description}`);
    });
    console.log('='.repeat(80));
  }
}
