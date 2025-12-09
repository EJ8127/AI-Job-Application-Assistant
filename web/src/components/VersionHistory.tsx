'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  History,
  RotateCcw,
  Clock,
  Eye,
  Save,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Version {
  id: string;
  versionNumber: number;
  name: string;
  changeNotes: string | null;
  createdAt: string;
  content?: any;
}

interface VersionHistoryProps {
  documentType: 'resume' | 'cover-letter';
  documentId: string;
  currentVersion?: number;
  onRestore?: (version: Version) => void;
}

export default function VersionHistory({
  documentType,
  documentId,
  currentVersion = 1,
  onRestore,
}: VersionHistoryProps) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [changeNotes, setChangeNotes] = useState('');
  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null);
  const [previewVersion, setPreviewVersion] = useState<Version | null>(null);

  const apiPath = documentType === 'resume' ? 'resumes' : 'cover-letters';

  const fetchVersions = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiClient.fetch<Version[]>(`/${apiPath}/${documentId}/versions`);
      setVersions(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Error fetching versions:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && documentId) {
      fetchVersions();
    }
  }, [isOpen, documentId]);

  const handleSaveVersion = async () => {
    try {
      setSaving(true);
      setError(null);

      await apiClient.fetch(`/${apiPath}/${documentId}/versions`, {
        method: 'POST',
        body: JSON.stringify({ changeNotes }),
      });

      setShowSaveDialog(false);
      setChangeNotes('');
      fetchVersions();

      // Show success toast
      const toast = document.createElement('div');
      toast.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
      toast.textContent = 'Version saved successfully!';
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 3000);
    } catch (err: any) {
      console.error('Error saving version:', err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async (version: Version) => {
    try {
      setRestoring(true);
      setError(null);

      await apiClient.fetch(`/${apiPath}/${documentId}/versions/${version.id}/restore`, {
        method: 'POST',
      });

      if (onRestore) {
        onRestore(version);
      }

      setSelectedVersion(null);
      setIsOpen(false);

      // Show success toast
      const toast = document.createElement('div');
      toast.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
      toast.textContent = `Restored to version ${version.versionNumber}!`;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 3000);

      // Reload the page to show restored content
      window.location.reload();
    } catch (err: any) {
      console.error('Error restoring version:', err);
      setError(err.message);
    } finally {
      setRestoring(false);
    }
  };

  const fetchVersionContent = async (version: Version) => {
    try {
      const data = await apiClient.fetch<Version>(`/${apiPath}/${documentId}/versions/${version.id}`);
      setPreviewVersion(data);
    } catch (err: any) {
      console.error('Error fetching version content:', err);
    }
  };

  return (
    <>
      {/* Version History Button */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            Version History
            {currentVersion > 1 && (
              <Badge variant="secondary" className="ml-1">v{currentVersion}</Badge>
            )}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Version History
            </DialogTitle>
            <DialogDescription>
              View and restore previous versions of your {documentType === 'resume' ? 'resume' : 'cover letter'}.
              Current version: v{currentVersion}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Save Version Button */}
            <div className="flex justify-end">
              <Button
                onClick={() => setShowSaveDialog(true)}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                Save Current Version
              </Button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                <AlertCircle className="h-4 w-4" />
                <span>{error}</span>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            )}

            {/* Version List */}
            {!loading && versions.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <History className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>No saved versions yet.</p>
                <p className="text-sm mt-1">Save a version to start tracking changes.</p>
              </div>
            )}

            {!loading && versions.length > 0 && (
              <div className="space-y-3">
                {versions.map((version) => (
                  <Card
                    key={version.id}
                    className={`transition-all cursor-pointer hover:shadow-md ${
                      selectedVersion?.id === version.id ? 'ring-2 ring-cyan-500' : ''
                    }`}
                    onClick={() => setSelectedVersion(
                      selectedVersion?.id === version.id ? null : version
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline">v{version.versionNumber}</Badge>
                          <div>
                            <p className="font-medium">{version.name}</p>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                              <Clock className="h-3 w-3" />
                              {format(new Date(version.createdAt), 'MMM d, yyyy h:mm a')}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {selectedVersion?.id === version.id ? (
                            <ChevronUp className="h-4 w-4 text-gray-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-gray-400" />
                          )}
                        </div>
                      </div>

                      {/* Expanded View */}
                      {selectedVersion?.id === version.id && (
                        <div className="mt-4 pt-4 border-t space-y-3">
                          {version.changeNotes && (
                            <div>
                              <p className="text-sm font-medium text-gray-600">Change Notes:</p>
                              <p className="text-sm text-gray-500">{version.changeNotes}</p>
                            </div>
                          )}
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                fetchVersionContent(version);
                              }}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              Preview
                            </Button>
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRestoreVersion(version);
                              }}
                              disabled={restoring}
                            >
                              {restoring ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <RotateCcw className="h-4 w-4 mr-2" />
                              )}
                              Restore
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Save Version Dialog */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Version</DialogTitle>
            <DialogDescription>
              Save the current state as a new version. You can add notes to describe the changes.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="changeNotes">Change Notes (optional)</Label>
            <Input
              id="changeNotes"
              placeholder="e.g., Updated work experience section"
              value={changeNotes}
              onChange={(e) => setChangeNotes(e.target.value)}
              className="mt-2"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveVersion} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Version
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={!!previewVersion} onOpenChange={() => setPreviewVersion(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Version {previewVersion?.versionNumber} Preview
            </DialogTitle>
            <DialogDescription>
              {previewVersion?.name} - {previewVersion?.createdAt && format(new Date(previewVersion.createdAt), 'MMM d, yyyy h:mm a')}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {previewVersion?.content && (
              <div className="bg-gray-50 p-4 rounded-lg border">
                <pre className="text-sm whitespace-pre-wrap overflow-x-auto">
                  {JSON.stringify(previewVersion.content, null, 2)}
                </pre>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewVersion(null)}>
              Close
            </Button>
            <Button
              onClick={() => {
                if (previewVersion) {
                  handleRestoreVersion(previewVersion);
                }
              }}
              disabled={restoring}
            >
              {restoring ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <RotateCcw className="h-4 w-4 mr-2" />
              )}
              Restore This Version
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
