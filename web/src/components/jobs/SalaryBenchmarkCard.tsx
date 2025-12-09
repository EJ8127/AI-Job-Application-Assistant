import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DollarSign,
  TrendingUp,
  Users,
  ExternalLink,
  AlertCircle,
  Info,
  RefreshCw,
  Briefcase,
} from 'lucide-react';
import { getBLSBenchmarksForJob, BLSBenchmarkData } from '@/lib/blsBenchmarks.api';
import { useRouter } from 'next/navigation';

interface SalaryBenchmarkCardProps {
  jobId: string;
  jobTitle: string;
  location?: string;
  postedSalaryMin?: string;
  postedSalaryMax?: string;
}

export default function SalaryBenchmarkCard({
  jobId,
  jobTitle,
  location,
  postedSalaryMin,
  postedSalaryMax,
}: SalaryBenchmarkCardProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [benchmarkData, setBenchmarkData] = useState<BLSBenchmarkData | null>(null);

  useEffect(() => {
    loadBenchmarkData();
  }, [jobId]);

  const loadBenchmarkData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await getBLSBenchmarksForJob(jobId);

      if (response.success && response.data) {
        setBenchmarkData(response.data);
      } else {
        throw new Error(response.error || 'Failed to load salary benchmarks');
      }
    } catch (err: any) {
      console.error('[Salary Benchmarks] Error loading data:', err);
      setError(err.message || 'Failed to load salary benchmarks. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatSalary = (amount: number): string => {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(2)}M`;
    } else if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(0)}K`;
    }
    return `$${amount.toLocaleString()}`;
  };

  const calculatePercentile = (salary: number, benchmarks: BLSBenchmarkData['percentiles']): number => {
    if (salary <= benchmarks.p25) return 25;
    if (salary <= benchmarks.p50) {
      const range = benchmarks.p50 - benchmarks.p25;
      const offset = salary - benchmarks.p25;
      return 25 + (offset / range) * 25;
    }
    if (salary <= benchmarks.p75) {
      const range = benchmarks.p75 - benchmarks.p50;
      const offset = salary - benchmarks.p50;
      return 50 + (offset / range) * 25;
    }
    if (benchmarks.p90 && salary <= benchmarks.p90) {
      const range = benchmarks.p90 - benchmarks.p75;
      const offset = salary - benchmarks.p75;
      return 75 + (offset / range) * 15;
    }
    return 90;
  };

  const getComparisonMessage = (): string | null => {
    if (!postedSalaryMin || !postedSalaryMax || !benchmarkData) return null;

    const minSalary = parseFloat(postedSalaryMin.replace(/[^0-9.-]+/g, ''));
    const maxSalary = parseFloat(postedSalaryMax.replace(/[^0-9.-]+/g, ''));

    if (isNaN(minSalary) || isNaN(maxSalary)) return null;

    const minPercentile = Math.round(calculatePercentile(minSalary, benchmarkData.percentiles));
    const maxPercentile = Math.round(calculatePercentile(maxSalary, benchmarkData.percentiles));

    if (maxSalary < benchmarkData.percentiles.p25) {
      return '⚠️ Posted range is below market averages';
    } else if (minSalary > benchmarkData.percentiles.p75) {
      return '✅ Posted range is above market averages';
    } else {
      return `📊 Posted range aligns with ${minPercentile}th-${maxPercentile}th percentile`;
    }
  };

  // Loading state
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            <CardTitle>BLS Salary Benchmarks</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            <CardTitle>BLS Salary Benchmarks</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Unable to Load Salary Data</AlertTitle>
            <AlertDescription className="mt-2">
              {error}
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={loadBenchmarkData}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // No data state
  if (!benchmarkData) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            <CardTitle>BLS Salary Benchmarks</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>No Data Available</AlertTitle>
            <AlertDescription>
              Salary benchmark data is not available for this position.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            <CardTitle>BLS Salary Benchmarks</CardTitle>
          </div>
          {benchmarkData.cached && (
            <Badge variant="secondary" className="text-xs">
              Cached Data
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Data Scope Notice */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle className="text-sm">
            {benchmarkData.metroArea && !benchmarkData.metroArea.includes('National')
              ? 'State-Level Data'
              : 'National Average Data'}
          </AlertTitle>
          <AlertDescription className="text-xs">
            {benchmarkData.metroArea && !benchmarkData.metroArea.includes('National')
              ? `This data shows ${benchmarkData.metroArea} averages. Salaries may vary based on city, experience, and company size.`
              : 'This data shows U.S. national averages. Local salaries may vary significantly based on your location\'s cost of living and market demand.'}
          </AlertDescription>
        </Alert>

        {/* Occupation Info */}
        <div>
          <div className="flex items-start gap-2 mb-2">
            <Briefcase className="h-4 w-4 mt-1 text-gray-500" />
            <div>
              <p className="font-semibold text-lg">{benchmarkData.socTitle}</p>
              <p className="text-sm text-gray-600">SOC Code: {benchmarkData.socCode}</p>
            </div>
          </div>
          {benchmarkData.metroArea && (
            <p className="text-sm text-gray-600 ml-6">📍 {benchmarkData.metroArea}</p>
          )}
          <p className="text-xs text-gray-500 ml-6">Data Year: {benchmarkData.dataYear}</p>
        </div>

        {/* Percentile Display */}
        <div>
          <h4 className="font-semibold mb-3 text-sm text-gray-700">Salary Percentiles</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-xs text-gray-600 mb-1">25th</div>
              <div className="text-xl font-bold text-blue-700">
                {formatSalary(benchmarkData.percentiles.p25)}
              </div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-xs text-gray-600 mb-1">50th (Median)</div>
              <div className="text-xl font-bold text-green-700">
                {formatSalary(benchmarkData.percentiles.p50)}
              </div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="text-xs text-gray-600 mb-1">75th</div>
              <div className="text-xl font-bold text-purple-700">
                {formatSalary(benchmarkData.percentiles.p75)}
              </div>
            </div>
            {benchmarkData.percentiles.p90 && (
              <div className="text-center p-3 bg-orange-50 rounded-lg">
                <div className="text-xs text-gray-600 mb-1">90th</div>
                <div className="text-xl font-bold text-orange-700">
                  {formatSalary(benchmarkData.percentiles.p90)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Visual Percentile Bar */}
        <div>
          <div className="relative h-8 bg-gradient-to-r from-blue-200 via-green-200 via-purple-200 to-orange-200 rounded-lg overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-between px-2 text-xs font-semibold text-gray-700">
              <span>{formatSalary(benchmarkData.percentiles.p25)}</span>
              <span>{formatSalary(benchmarkData.percentiles.p50)}</span>
              <span>{formatSalary(benchmarkData.percentiles.p75)}</span>
            </div>
          </div>
        </div>

        {/* Posted Salary Comparison */}
        {(postedSalaryMin || postedSalaryMax) && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold mb-2 text-sm">Posted Range vs. Market</h4>
            <div className="space-y-1">
              {postedSalaryMin && postedSalaryMax && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Posted Range:</span>
                  <span className="font-medium">{postedSalaryMin} - {postedSalaryMax}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Market Median (50th):</span>
                <span className="font-medium">{formatSalary(benchmarkData.percentiles.p50)}</span>
              </div>
              {getComparisonMessage() && (
                <div className="text-sm text-gray-700 mt-2 pt-2 border-t">
                  {getComparisonMessage()}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Employment Stats */}
        {benchmarkData.employmentCount && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Users className="h-4 w-4" />
            <span>Employment in area: ~{benchmarkData.employmentCount.toLocaleString()} workers</span>
          </div>
        )}

        {/* CTA to Salary Negotiation */}
        <div className="p-4 bg-blue-50 rounded-lg">
          <div className="flex items-start gap-3">
            <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-sm">Use This Data for Negotiations</h4>
              <p className="text-xs text-gray-600 mt-1">
                These benchmarks can strengthen your salary negotiation strategy.
              </p>
              <Button
                variant="link"
                className="pl-0 mt-2 h-auto p-0 text-blue-600 text-sm"
                onClick={() => router.push('/salary-negotiation')}
              >
                Generate Talking Points →
              </Button>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle className="text-sm">Data Source & Accuracy</AlertTitle>
          <AlertDescription className="text-xs text-gray-600 space-y-1 mt-2">
            <p>{benchmarkData.disclaimer}</p>
            <a
              href={`https://www.bls.gov/oes/current/oes${benchmarkData.socCode.replace('-', '')}.htm`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline inline-flex items-center gap-1 mt-2"
            >
              View Full BLS Report <ExternalLink className="h-3 w-3" />
            </a>
          </AlertDescription>
        </Alert>

        {/* Last Updated */}
        <p className="text-xs text-gray-500 text-center">
          Last updated: {new Date(benchmarkData.lastUpdated).toLocaleDateString()}
        </p>
      </CardContent>
    </Card>
  );
}
