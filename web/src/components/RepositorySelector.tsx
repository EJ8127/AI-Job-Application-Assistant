"use client";

import React, { useState, useEffect } from "react";
import { githubApi, GitHubRepository } from "@/lib/github.api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Star, GitFork, Eye, AlertCircle, ExternalLink } from "lucide-react";

interface RepositorySelectorProps {
  onSync?: () => void;
}

export default function RepositorySelector({ onSync }: RepositorySelectorProps = {}) {
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [selectedRepoIds, setSelectedRepoIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [hasAttemptedFetch, setHasAttemptedFetch] = useState(false);

  useEffect(() => {
    // Only fetch once when component mounts
    if (!hasAttemptedFetch) {
      fetchRepositories();
      setHasAttemptedFetch(true);
    }
  }, [hasAttemptedFetch]);

  const fetchRepositories = async () => {
    try {
      setLoading(true);
      const result = await githubApi.getRepositories();
      setRepositories(result.repositories);

      // Pre-select featured repos
      const featuredIds = result.repositories
        .filter((repo) => repo.isFeatured)
        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
        .map((repo) => repo.id);
      setSelectedRepoIds(featuredIds);
    } catch (error: any) {
      console.error("Failed to fetch repositories:", error);
      console.error("Error details:", { code: error?.code, message: error?.message, status: error?.status });

      // Don't show error if user is not connected to GitHub (401/403)
      if (error?.code !== 'UNAUTHORIZED' && error?.code !== 'FORBIDDEN') {
        setMessage({ type: 'error', text: 'Failed to load repositories. Please try refreshing the page.' });
      }
      // Set empty repositories to show the "no repositories" state
      setRepositories([]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleRepo = (repoId: string) => {
    setSelectedRepoIds((prev) => {
      if (prev.includes(repoId)) {
        return prev.filter((id) => id !== repoId);
      } else {
        return [...prev, repoId];
      }
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await githubApi.bulkUpdateFeatured(selectedRepoIds);
      setMessage({ type: 'success', text: `${selectedRepoIds.length} featured repositories updated.` });
      await fetchRepositories();
    } catch (error) {
      console.error("Failed to save featured repositories:", error);
      setMessage({ type: 'error', text: 'Failed to save featured repositories.' });
    } finally {
      setSaving(false);
    }
  };

  const getLanguageColor = (language: string | null): string => {
    if (!language) return "bg-gray-500";

    const colors: Record<string, string> = {
      JavaScript: "bg-yellow-400",
      TypeScript: "bg-blue-500",
      Python: "bg-blue-600",
      Java: "bg-red-500",
      Go: "bg-cyan-500",
      Rust: "bg-orange-600",
      Ruby: "bg-red-600",
      PHP: "bg-purple-500",
      Swift: "bg-orange-500",
      Kotlin: "bg-purple-600",
      C: "bg-gray-600",
      "C++": "bg-pink-500",
      "C#": "bg-green-600",
      HTML: "bg-orange-500",
      CSS: "bg-blue-400",
    };

    return colors[language] || "bg-gray-500";
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Featured Repositories</CardTitle>
          <CardDescription>Loading repositories...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (repositories.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Featured Repositories</CardTitle>
          <CardDescription>No repositories found</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">No Repositories Yet</p>
            <p className="text-sm text-muted-foreground max-w-md mt-2">
              Click the "Sync Repositories" button above to import your GitHub repositories.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Featured Repositories</CardTitle>
        <CardDescription>
          Select up to 6 repositories to showcase on your profile ({selectedRepoIds.length}{" "}
          selected)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {message && (
          <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300' : 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300'}`}>
            {message.text}
          </div>
        )}
        <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
          {repositories.map((repo) => (
            <div
              key={repo.id}
              className={`flex items-start gap-3 p-4 border rounded-lg hover:bg-accent/50 transition-colors ${
                selectedRepoIds.includes(repo.id) ? "border-primary bg-accent/30" : ""
              }`}
            >
              <Checkbox
                checked={selectedRepoIds.includes(repo.id)}
                onCheckedChange={() => handleToggleRepo(repo.id)}
                disabled={
                  selectedRepoIds.length >= 6 && !selectedRepoIds.includes(repo.id)
                }
                className="mt-1"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                    >
                      {repo.name}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <p className="text-xs text-muted-foreground">{repo.fullName}</p>
                  </div>
                </div>

                {repo.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {repo.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  {repo.primaryLanguage && (
                    <div className="flex items-center gap-1.5">
                      <div
                        className={`w-3 h-3 rounded-full ${getLanguageColor(
                          repo.primaryLanguage
                        )}`}
                      />
                      <span>{repo.primaryLanguage}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3" />
                    <span>{repo.stars}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <GitFork className="h-3 w-3" />
                    <span>{repo.forks}</span>
                  </div>

                  {repo.lastCommitAt && (
                    <span>
                      Updated {new Date(repo.lastCommitAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                {repo.topics && repo.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {repo.topics.slice(0, 5).map((topic) => (
                      <Badge key={topic} variant="secondary" className="text-xs">
                        {topic}
                      </Badge>
                    ))}
                    {repo.topics.length > 5 && (
                      <Badge variant="secondary" className="text-xs">
                        +{repo.topics.length - 5}
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2 pt-4 border-t">
          <Button onClick={handleSave} disabled={saving} className="flex-1">
            {saving ? "Saving..." : "Save Featured Repositories"}
          </Button>
          <Button
            onClick={fetchRepositories}
            variant="outline"
            disabled={loading || saving}
          >
            Refresh
          </Button>
        </div>

        {selectedRepoIds.length >= 6 && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            You've reached the maximum of 6 featured repositories. Unselect one to choose
            another.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
