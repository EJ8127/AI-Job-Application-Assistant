"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb, CheckCircle2, AlertCircle, TrendingUp } from "lucide-react";
import { Recommendation } from "@/lib/successOptimization.api";

interface Props {
  recommendations: Recommendation[];
}

export default function OptimizationRecommendations({
  recommendations,
}: Props) {
  const getPriorityColor = (priority: number) => {
    if (priority === 1) return "bg-red-50 border-red-200";
    if (priority === 2) return "bg-orange-50 border-orange-200";
    if (priority === 3) return "bg-yellow-50 border-yellow-200";
    return "bg-blue-50 border-blue-200";
  };

  const getPriorityIcon = (priority: number) => {
    if (priority === 1) return <AlertCircle className="text-red-600" size={20} />;
    if (priority === 2) return <AlertCircle className="text-orange-600" size={20} />;
    return <Lightbulb className="text-yellow-600" size={20} />;
  };

  if (recommendations.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <CheckCircle2 className="mx-auto mb-4 text-green-500" size={48} />
          <p className="text-gray-600">
            Great job! No immediate recommendations at this time.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb size={20} />
          Actionable Recommendations
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recommendations.map((rec, index) => (
            <div
              key={index}
              className={`p-4 border rounded-lg ${getPriorityColor(rec.priority)}`}
            >
              <div className="flex items-start gap-3">
                <div className="shrink-0 mt-0.5">
                  {getPriorityIcon(rec.priority)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">{rec.title}</h3>
                    <span className="text-xs font-medium text-gray-600 bg-white px-2 py-1 rounded">
                      Priority {rec.priority}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-3">{rec.description}</p>
                  {rec.actionItems && rec.actionItems.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-gray-700 mb-2">
                        Action Items:
                      </p>
                      <ul className="space-y-1">
                        {rec.actionItems.map((item, itemIndex) => (
                          <li
                            key={itemIndex}
                            className="text-sm text-gray-700 flex items-start gap-2"
                          >
                            <CheckCircle2
                              className="text-green-600 shrink-0 mt-0.5"
                              size={16}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

