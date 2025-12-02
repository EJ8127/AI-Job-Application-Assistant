import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Network, 
  TrendingUp, 
  DollarSign,
  Clock,
  Users,
  Briefcase,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { getNetworkingROI, NetworkingROIData } from '@/lib/jobs.api';
import { Badge } from '@/components/ui/badge';

export default function NetworkingROI() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<NetworkingROIData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getNetworkingROI(90);
      setData(result);
    } catch (err: any) {
      console.error('Failed to load networking ROI:', err);
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <AlertCircle className="mx-auto mb-4 text-red-500" size={48} />
          <p className="text-red-600">{error || 'Failed to load data'}</p>
          <button
            onClick={loadData}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retry
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <Card>
        <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Network className="text-blue-600" size={20} />
          Network ROI & Relationship Analytics
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Users className="text-blue-600" size={18} />
              <p className="text-sm text-gray-600">Activities</p>
            </div>
            <p className="text-2xl font-bold text-blue-600">{data.summary.totalActivities}</p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="text-green-600" size={18} />
              <p className="text-sm text-gray-600">Time Invested</p>
            </div>
            <p className="text-2xl font-bold text-green-600">
              {data.summary.totalTimeInvestedHours.toFixed(1)}h
            </p>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="text-purple-600" size={18} />
              <p className="text-sm text-gray-600">ROI</p>
            </div>
            <p className={`text-2xl font-bold ${data.summary.roi >= 0 ? 'text-purple-600' : 'text-red-600'}`}>
              {data.summary.roi >= 0 ? '+' : ''}{data.summary.roi.toFixed(1)}%
            </p>
          </div>
          <div className="p-4 bg-orange-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Briefcase className="text-orange-600" size={18} />
              <p className="text-sm text-gray-600">Jobs from Network</p>
            </div>
            <p className="text-2xl font-bold text-orange-600">{data.metrics.jobsFromNetwork}</p>
          </div>
        </div>

        {/* Relationship Health Scores */}
        {data.relationshipHealth && (
          <div className="p-4 bg-indigo-50 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Users className="text-indigo-600" size={18} />
              Relationship Health & Engagement
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <p className="text-xs text-gray-500">Avg Health Score</p>
                <p className="text-xl font-bold text-indigo-600">
                  {data.relationshipHealth.averageHealthScore}/100
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Avg Engagement</p>
                <p className="text-xl font-bold text-indigo-600">
                  {data.relationshipHealth.averageEngagementFrequency.toFixed(1)}/mo
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Total Contacts</p>
                <p className="text-xl font-bold text-indigo-600">
                  {data.relationshipHealth.totalContacts}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Healthy (70+)</p>
                <p className="text-xl font-bold text-green-600">
                  {data.relationshipHealth.healthyContacts}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Needs Attention</p>
                <p className="text-xl font-bold text-red-600">
                  {data.relationshipHealth.needsAttention}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="p-4 border rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Referrals Generated</p>
            <p className="text-xl font-bold">{data.metrics.referralsGenerated}</p>
          </div>
          <div className="p-4 border rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Successful Referrals</p>
            <p className="text-xl font-bold text-green-600">{data.metrics.successfulReferrals}</p>
          </div>
          <div className="p-4 border rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Info Interviews</p>
            <p className="text-xl font-bold">{data.metrics.informationalInterviewsCompleted}</p>
          </div>
          <div className="p-4 border rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Offers from Network</p>
            <p className="text-xl font-bold text-green-600">{data.metrics.offersFromNetwork}</p>
          </div>
          <div className="p-4 border rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Total Cost</p>
            <p className="text-xl font-bold">${data.summary.totalCost.toFixed(2)}</p>
          </div>
          <div className="p-4 border rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Value Generated</p>
            <p className="text-xl font-bold text-green-600">${data.summary.valueGenerated.toLocaleString()}</p>
          </div>
        </div>

        {/* Contacts by Relationship Health */}
        {data.contactsByHealth && data.contactsByHealth.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Users className="text-indigo-600" size={18} />
              Contacts by Relationship Health
            </h3>
            <div className="space-y-2">
              {data.contactsByHealth.slice(0, 10).map((contact) => (
                <div key={contact.contactId} className="p-4 border rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-gray-900">{contact.name}</p>
                        <Badge 
                          variant={contact.healthScore >= 70 ? "default" : contact.healthScore >= 50 ? "outline" : "destructive"}
                          className={contact.healthScore >= 70 ? "bg-green-100 text-green-800" : contact.healthScore >= 50 ? "" : "bg-red-100 text-red-800"}
                        >
                          {contact.healthScore}/100
                        </Badge>
                      </div>
                      {contact.company && (
                        <p className="text-sm text-gray-600">{contact.company}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span>Engagement: {contact.engagementFrequency.toFixed(1)}/mo</span>
                        {contact.lastContactDate && (
                          <span>Last: {new Date(contact.lastContactDate).toLocaleDateString()}</span>
                        )}
                        <span>{contact.interactionCount} interactions</span>
                      </div>
                    </div>
                    <div className="text-right">
                      {contact.roiScore > 0 && (
                        <p className="text-sm font-semibold text-purple-600">
                          ROI: {contact.roiScore}
                        </p>
                      )}
                      {contact.valueGenerated > 0 && (
                        <p className="text-xs text-gray-500">
                          Value: ${contact.valueGenerated.toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Contacts by ROI (Fallback) */}
        {(!data.contactsByHealth || data.contactsByHealth.length === 0) && data.topContacts && data.topContacts.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <TrendingUp className="text-blue-600" size={18} />
              Top Contacts by ROI
            </h3>
            <div className="space-y-2">
              {data.topContacts.slice(0, 5).map((contact) => (
                <div key={contact.contactId || (contact as any).id} className="p-3 border rounded-lg flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{contact.name}</p>
                    {contact.company && (
                      <p className="text-sm text-gray-600">{contact.company}</p>
                    )}
                  </div>
                  <div className="text-right">
                    {contact.roiScore !== undefined && contact.roiScore > 0 && (
                      <Badge variant="outline" className="mb-1">
                        ROI: {contact.roiScore}
                      </Badge>
                    )}
                    {contact.valueGenerated !== undefined && contact.valueGenerated > 0 && (
                      <p className="text-xs text-gray-500">
                        ${contact.valueGenerated} value
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
    </div>
  );
}

