'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronDown, ChevronUp, TrendingUp, AlertTriangle, CheckCircle2, DollarSign, Calendar, Target } from 'lucide-react';
import { CareerPathSimulationResult, CareerPathTrajectory } from '@/types/careerPath.types';

interface TrajectoryViewProps {
  simulation: CareerPathSimulationResult;
}

export default function TrajectoryView({ simulation }: TrajectoryViewProps) {
  const [expandedPaths, setExpandedPaths] = useState<Record<string, boolean>>({});

  const togglePath = (pathName: string) => {
    setExpandedPaths(prev => ({ ...prev, [pathName]: !prev[pathName] }));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getSeverityColor = (severity: 'high' | 'medium' | 'low') => {
    switch (severity) {
      case 'high': return 'text-red-600 bg-red-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-blue-600 bg-blue-50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Recommendation Section */}
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Target className="h-5 w-5 text-blue-600" />
            <span>Recommended Path</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <h3 className="text-xl font-semibold text-blue-900 mb-2">
            {simulation.recommendation.optimalPath}
          </h3>
          <p className="text-gray-700 mb-4">{simulation.recommendation.reasoning}</p>

          <div className="mt-4">
            <h4 className="font-semibold mb-2">Next Steps:</h4>
            <ul className="list-disc list-inside space-y-1">
              {simulation.recommendation.nextSteps.map((step, idx) => (
                <li key={idx} className="text-gray-700">{step}</li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Career Paths */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Career Paths</h2>
        {simulation.trajectories.map((trajectory, idx) => (
          <Card key={idx} className="overflow-hidden">
            <CardHeader
              className="cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={() => togglePath(trajectory.pathName)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="flex items-center space-x-2">
                    <span>{trajectory.pathName}</span>
                    <Badge variant="outline">
                      Overall Score: {trajectory.successCriteriaScore.overall}/100
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-gray-600 mt-2">{trajectory.description}</p>
                </div>
                <button className="ml-4">
                  {expandedPaths[trajectory.pathName] ? (
                    <ChevronUp className="h-5 w-5" />
                  ) : (
                    <ChevronDown className="h-5 w-5" />
                  )}
                </button>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div>
                  <p className="text-sm text-gray-600">5-Year Earnings (Avg)</p>
                  <p className="text-lg font-semibold">
                    {formatCurrency(trajectory.fiveYearTotalEarnings.averageCase)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">10-Year Earnings (Avg)</p>
                  <p className="text-lg font-semibold">
                    {formatCurrency(trajectory.tenYearTotalEarnings.averageCase)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Work-Life Balance</p>
                  <p className="text-lg font-semibold">
                    {trajectory.successCriteriaScore.workLifeBalance}/100
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Growth Potential</p>
                  <p className="text-lg font-semibold">
                    {trajectory.successCriteriaScore.learningOpportunities}/100
                  </p>
                </div>
              </div>
            </CardHeader>

            {expandedPaths[trajectory.pathName] && (
              <CardContent className="border-t">
                <Tabs defaultValue="milestones" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="milestones">Milestones</TabsTrigger>
                    <TabsTrigger value="earnings">Earnings</TabsTrigger>
                    <TabsTrigger value="criteria">Success Criteria</TabsTrigger>
                    <TabsTrigger value="risks">Risks</TabsTrigger>
                  </TabsList>

                  <TabsContent value="milestones" className="space-y-6 mt-4">
                    {/* 5-Year Milestones */}
                    <div>
                      <h4 className="font-semibold mb-3 flex items-center space-x-2">
                        <Calendar className="h-4 w-4" />
                        <span>5-Year Milestones</span>
                      </h4>
                      <div className="space-y-3">
                        {trajectory.fiveYearMilestones.map((milestone, idx) => (
                          <div key={idx} className="border-l-4 border-blue-500 pl-4 py-2">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold">Year {milestone.year}: {milestone.title}</p>
                                <p className="text-sm text-gray-600">{milestone.description}</p>
                                <p className="text-sm font-semibold text-green-600 mt-1">
                                  {formatCurrency(milestone.totalComp)} total comp
                                </p>
                                {milestone.skillsRequired.length > 0 && (
                                  <div className="mt-2">
                                    <p className="text-xs text-gray-500">Skills Required:</p>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {milestone.skillsRequired.map((skill, sIdx) => (
                                        <Badge key={sIdx} variant="secondary" className="text-xs">
                                          {skill}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                              <Badge variant="outline" className="ml-2">
                                {milestone.probabilityOfAttainment}% likely
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 10-Year Milestones */}
                    <div>
                      <h4 className="font-semibold mb-3 flex items-center space-x-2">
                        <Calendar className="h-4 w-4" />
                        <span>10-Year Milestones</span>
                      </h4>
                      <div className="space-y-3">
                        {trajectory.tenYearMilestones.map((milestone, idx) => (
                          <div key={idx} className="border-l-4 border-purple-500 pl-4 py-2">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold">Year {milestone.year}: {milestone.title}</p>
                                <p className="text-sm text-gray-600">{milestone.description}</p>
                                <p className="text-sm font-semibold text-green-600 mt-1">
                                  {formatCurrency(milestone.totalComp)} total comp
                                </p>
                              </div>
                              <Badge variant="outline" className="ml-2">
                                {milestone.probabilityOfAttainment}% likely
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="earnings" className="space-y-4 mt-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* 5-Year Earnings */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm">5-Year Total</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div>
                            <p className="text-xs text-gray-500">Best Case</p>
                            <p className="text-lg font-semibold text-green-600">
                              {formatCurrency(trajectory.fiveYearTotalEarnings.bestCase)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Average Case</p>
                            <p className="text-lg font-semibold">
                              {formatCurrency(trajectory.fiveYearTotalEarnings.averageCase)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Worst Case</p>
                            <p className="text-lg font-semibold text-red-600">
                              {formatCurrency(trajectory.fiveYearTotalEarnings.worstCase)}
                            </p>
                          </div>
                        </CardContent>
                      </Card>

                      {/* 10-Year Earnings */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm">10-Year Total</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div>
                            <p className="text-xs text-gray-500">Best Case</p>
                            <p className="text-lg font-semibold text-green-600">
                              {formatCurrency(trajectory.tenYearTotalEarnings.bestCase)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Average Case</p>
                            <p className="text-lg font-semibold">
                              {formatCurrency(trajectory.tenYearTotalEarnings.averageCase)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Worst Case</p>
                            <p className="text-lg font-semibold text-red-600">
                              {formatCurrency(trajectory.tenYearTotalEarnings.worstCase)}
                            </p>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Lifetime Earnings */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm">Lifetime (40 years)</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div>
                            <p className="text-xs text-gray-500">Best Case</p>
                            <p className="text-lg font-semibold text-green-600">
                              {formatCurrency(trajectory.lifetimeEarnings.bestCase)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Average Case</p>
                            <p className="text-lg font-semibold">
                              {formatCurrency(trajectory.lifetimeEarnings.averageCase)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Worst Case</p>
                            <p className="text-lg font-semibold text-red-600">
                              {formatCurrency(trajectory.lifetimeEarnings.worstCase)}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="criteria" className="mt-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {Object.entries(trajectory.successCriteriaScore).map(([key, value]) => (
                        key !== 'overall' && (
                          <div key={key} className="border rounded-lg p-4">
                            <p className="text-sm text-gray-600 capitalize">
                              {key.replace(/([A-Z])/g, ' $1').trim()}
                            </p>
                            <p className="text-2xl font-bold">{value}/100</p>
                            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{ width: `${value}%` }}
                              />
                            </div>
                          </div>
                        )
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="risks" className="space-y-3 mt-4">
                    {trajectory.riskFactors.map((risk, idx) => (
                      <div key={idx} className={`border rounded-lg p-4 ${getSeverityColor(risk.severity)}`}>
                        <div className="flex items-start space-x-3">
                          <AlertTriangle className="h-5 w-5 mt-0.5" />
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <p className="font-semibold">{risk.factor}</p>
                              <Badge variant="outline" className={getSeverityColor(risk.severity)}>
                                {risk.severity} severity
                              </Badge>
                            </div>
                            <p className="text-sm"><strong>Mitigation:</strong> {risk.mitigation}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </TabsContent>
                </Tabs>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* Industry Context */}
      <Card>
        <CardHeader>
          <CardTitle>Industry Context: {simulation.industryContext.economicOutlook}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">Current Trends</h4>
            <ul className="list-disc list-inside space-y-1">
              {simulation.industryContext.trends.map((trend, idx) => (
                <li key={idx} className="text-gray-700">{trend}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-2">Demand Forecast</h4>
            <p className="text-gray-700">{simulation.industryContext.demandForecast}</p>
          </div>
          {simulation.industryContext.disruptionRisks.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2 flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                <span>Disruption Risks</span>
              </h4>
              <ul className="list-disc list-inside space-y-1">
                {simulation.industryContext.disruptionRisks.map((risk, idx) => (
                  <li key={idx} className="text-gray-700">{risk}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
