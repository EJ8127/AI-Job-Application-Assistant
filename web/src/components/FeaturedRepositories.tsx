"use client";

import React, { useState, useEffect } from "react";
import { githubApi, GitHubRepository } from "@/lib/github.api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, GitFork, ExternalLink, Code2, Calendar } from "lucide-react";

interface FeaturedRepositoriesProps {
  userId: string;
  isOwnProfile?: boolean;
}

export default function FeaturedRepositories({ userId, isOwnProfile = false }: FeaturedRepositoriesProps) {
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedRepositories();
  }, [userId]);

  const fetchFeaturedRepositories = async () => {
    try {
      setLoading(true);
      const result = await githubApi.getFeaturedRepositories(userId);
      setRepositories(result.repositories);
    } catch (error) {
      console.error("Failed to fetch featured repositories:", error);
    } finally {
      setLoading(false);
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

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "today";
    if (diffDays === 1) return "yesterday";
    if (diffDays < 30) return `${diffDays} days ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Featured Projects</CardTitle>
          <CardDescription>Loading repositories...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (repositories.length === 0) {
    return null; // Don't show the section if there are no featured repos
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Code2 className="h-5 w-5" />
          Featured Projects
        </CardTitle>
        <CardDescription>
          {isOwnProfile ? "Your" : "Their"} showcase of technical work and contributions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          {repositories.map((repo) => (
            <a
              key={repo.id}
              href={repo.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block group"
            >
              <Card className="h-full transition-all hover:shadow-md hover:border-primary/50">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base group-hover:text-primary transition-colors flex items-center gap-1.5">
                        {repo.name}
                        <ExternalLink className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </CardTitle>
                      {repo.description && (
                        <CardDescription className="mt-1.5 line-clamp-2">
                          {repo.description}
                        </CardDescription>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 space-y-3">
                  {/* Stats */}
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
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
                      <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                      <span>{repo.stars}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <GitFork className="h-3.5 w-3.5" />
                      <span>{repo.forks}</span>
                    </div>
                  </div>

                  {/* Last updated */}
                  {repo.lastCommitAt && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>Updated {formatDate(repo.lastCommitAt)}</span>
                    </div>
                  )}

                  {/* Topics */}
                  {repo.topics && repo.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {repo.topics.slice(0, 4).map((topic) => (
                        <Badge
                          key={topic}
                          variant="secondary"
                          className="text-xs px-2 py-0.5"
                        >
                          {topic}
                        </Badge>
                      ))}
                      {repo.topics.length > 4 && (
                        <Badge
                          variant="secondary"
                          className="text-xs px-2 py-0.5"
                        >
                          +{repo.topics.length - 4}
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Linked Skills */}
                  {repo.repositorySkills && repo.repositorySkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t">
                      {repo.repositorySkills.map((rs) => (
                        <Badge
                          key={rs.id}
                          variant="outline"
                          className="text-xs px-2 py-0.5"
                        >
                          {rs.skill.skillName}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </a>
          ))}
        </div>

        {/* Language breakdown (optional) */}
        {repositories.length > 0 && (
          <div className="mt-6 pt-4 border-t">
            <h4 className="text-sm font-medium mb-3">Technologies Used</h4>
            <div className="flex flex-wrap gap-2">
              {Array.from(
                new Set(
                  repositories
                    .map((r) => r.primaryLanguage)
                    .filter((l): l is string => l !== null)
                )
              ).map((language) => (
                <Badge key={language} variant="secondary" className="gap-1.5">
                  <div
                    className={`w-2 h-2 rounded-full ${getLanguageColor(language)}`}
                  />
                  {language}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
