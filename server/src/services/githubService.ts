import {
  GitHubRepository,
  GitHubLanguages,
  GitHubContributorStats,
} from "../types/github.types";

export class GitHubService {
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  /**
   * Fetches all repositories for the authenticated user
   * @param page - Page number for pagination (default: 1)
   * @param perPage - Results per page (default: 100, max: 100)
   * @returns Array of GitHub repositories
   */
  async fetchUserRepositories(
    page: number = 1,
    perPage: number = 100
  ): Promise<GitHubRepository[]> {
    try {
      const response = await fetch(
        `https://api.github.com/user/repos?page=${page}&per_page=${perPage}&type=owner&sort=updated`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            Accept: "application/vnd.github.v3+json",
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to fetch repositories: ${response.status} - ${errorText}`
        );
      }

      const repos = (await response.json()) as GitHubRepository[];
      return repos;
    } catch (error) {
      console.error("[GitHub Service - Fetch Repos Error]", error);
      throw error;
    }
  }

  /**
   * Fetches all public repositories (paginated)
   * @returns Array of all public GitHub repositories
   */
  async fetchAllUserRepositories(): Promise<GitHubRepository[]> {
    const allRepos: GitHubRepository[] = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      const repos = await this.fetchUserRepositories(page, perPage);

      if (repos.length === 0) break;

      allRepos.push(...repos);

      if (repos.length < perPage) break; // Last page

      page++;
    }

    return allRepos;
  }

  /**
   * Fetches language breakdown for a specific repository
   * @param owner - Repository owner username
   * @param repo - Repository name
   * @returns Object with language names and byte counts
   */
  async fetchRepositoryLanguages(
    owner: string,
    repo: string
  ): Promise<GitHubLanguages> {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/languages`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            Accept: "application/vnd.github.v3+json",
          },
        }
      );

      if (!response.ok) {
        console.error(
          `Failed to fetch languages for ${owner}/${repo}: ${response.status}`
        );
        return {};
      }

      const languages = (await response.json()) as GitHubLanguages;
      return languages;
    } catch (error) {
      console.error(
        `[GitHub Service - Fetch Languages Error] ${owner}/${repo}`,
        error
      );
      return {};
    }
  }

  /**
   * Fetches contributor statistics for a repository
   * @param owner - Repository owner username
   * @param repo - Repository name
   * @returns Array of contributor statistics
   */
  async fetchContributorStats(
    owner: string,
    repo: string
  ): Promise<GitHubContributorStats[]> {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/stats/contributors`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            Accept: "application/vnd.github.v3+json",
          },
        }
      );

      if (response.status === 202) {
        // GitHub is computing stats, wait and retry
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return this.fetchContributorStats(owner, repo);
      }

      if (!response.ok) {
        console.error(
          `Failed to fetch contributor stats for ${owner}/${repo}: ${response.status}`
        );
        return [];
      }

      const stats = (await response.json()) as GitHubContributorStats[];
      return stats;
    } catch (error) {
      console.error(
        `[GitHub Service - Fetch Contributor Stats Error] ${owner}/${repo}`,
        error
      );
      return [];
    }
  }

  /**
   * Fetches recent public events for the user
   * @param username - GitHub username
   * @param page - Page number (default: 1)
   * @param perPage - Results per page (default: 30, max: 100)
   * @returns Array of public events
   */
  async fetchUserEvents(
    username: string,
    page: number = 1,
    perPage: number = 30
  ): Promise<any[]> {
    try {
      const response = await fetch(
        `https://api.github.com/users/${username}/events/public?page=${page}&per_page=${perPage}`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            Accept: "application/vnd.github.v3+json",
          },
        }
      );

      if (!response.ok) {
        console.error(
          `Failed to fetch events for ${username}: ${response.status}`
        );
        return [];
      }

      const events = (await response.json()) as any[];
      return events;
    } catch (error) {
      console.error(`[GitHub Service - Fetch Events Error] ${username}`, error);
      return [];
    }
  }

  /**
   * Calculates contribution metrics from events
   * @param username - GitHub username
   * @returns Contribution metrics object
   */
  async getContributionMetrics(username: string): Promise<{
    totalEvents: number;
    pushEvents: number;
    pullRequestEvents: number;
    issueEvents: number;
    recentActivityDays: number;
  }> {
    try {
      const events = await this.fetchUserEvents(username, 1, 100);

      const pushEvents = events.filter((e) => e.type === "PushEvent").length;
      const pullRequestEvents = events.filter(
        (e) => e.type === "PullRequestEvent"
      ).length;
      const issueEvents = events.filter((e) => e.type === "IssuesEvent").length;

      let recentActivityDays = 0;
      if (events.length > 0) {
        const mostRecentEvent = new Date(events[0].created_at);
        const oldestEvent = new Date(events[events.length - 1].created_at);
        const diffTime = Math.abs(
          mostRecentEvent.getTime() - oldestEvent.getTime()
        );
        recentActivityDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      return {
        totalEvents: events.length,
        pushEvents,
        pullRequestEvents,
        issueEvents,
        recentActivityDays,
      };
    } catch (error) {
      console.error(
        `[GitHub Service - Get Contribution Metrics Error] ${username}`,
        error
      );
      return {
        totalEvents: 0,
        pushEvents: 0,
        pullRequestEvents: 0,
        issueEvents: 0,
        recentActivityDays: 0,
      };
    }
  }

  /**
   * Tests if the access token is valid
   * @returns Boolean indicating if token is valid
   */
  async validateToken(): Promise<boolean> {
    try {
      const response = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          Accept: "application/vnd.github.v3+json",
        },
      });

      return response.ok;
    } catch (error) {
      console.error("[GitHub Service - Validate Token Error]", error);
      return false;
    }
  }

  /**
   * Checks GitHub API rate limit status
   * @returns Rate limit information
   */
  async checkRateLimit(): Promise<{
    limit: number;
    remaining: number;
    reset: Date;
  } | null> {
    try {
      const response = await fetch("https://api.github.com/rate_limit", {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          Accept: "application/vnd.github.v3+json",
        },
      });

      if (!response.ok) {
        return null;
      }

      const data: any = await response.json();
      const core = data.resources.core;

      return {
        limit: core.limit,
        remaining: core.remaining,
        reset: new Date(core.reset * 1000),
      };
    } catch (error) {
      console.error("[GitHub Service - Check Rate Limit Error]", error);
      return null;
    }
  }
}
