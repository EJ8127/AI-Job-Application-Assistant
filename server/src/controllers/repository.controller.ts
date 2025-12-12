import { Response } from "express";
import { prisma } from "../db";
import { sendErrorResponse } from "../utils/errorResponse";
import { GitHubService } from "../services/githubService";
import { AuthRequest } from "../middleware/auth.middleware";

/**
 * Syncs repositories from GitHub to the database
 * POST /api/repositories/sync
 */
export const syncRepositories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    // Get user's GitHub access token
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      select: { githubAccessToken: true, githubUsername: true },
    });

    if (!userProfile?.githubAccessToken || !userProfile?.githubUsername) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "GitHub account not connected");
      return;
    }

    const githubService = new GitHubService(userProfile.githubAccessToken);

    // Validate token before proceeding
    const isValid = await githubService.validateToken();
    if (!isValid) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "GitHub access token is invalid or expired");
      return;
    }

    // Fetch all repositories from GitHub
    const githubRepos = await githubService.fetchAllUserRepositories();

    // Filter out private repos (we only want public)
    const publicRepos = githubRepos.filter(repo => !repo.private);

    // Sync repos to database
    const syncedRepos = await Promise.all(
      publicRepos.map(async (repo) => {
        // Fetch language breakdown
        const languages = await githubService.fetchRepositoryLanguages(repo.owner.login, repo.name);

        // Upsert repository
        return await prisma.gitHubRepository.upsert({
          where: {
            userProfileId_githubRepoId: {
              userProfileId: userId,
              githubRepoId: BigInt(repo.id),
            },
          },
          update: {
            name: repo.name,
            fullName: repo.full_name,
            description: repo.description,
            htmlUrl: repo.html_url,
            homepage: repo.homepage,
            stars: repo.stargazers_count,
            forks: repo.forks_count,
            watchers: repo.watchers_count,
            openIssues: repo.open_issues_count,
            primaryLanguage: repo.language,
            languages: languages as any,
            topics: repo.topics,
            license: repo.license?.name,
            isPrivate: repo.private,
            isFork: repo.fork,
            isArchived: repo.archived,
            lastCommitAt: repo.pushed_at ? new Date(repo.pushed_at) : null,
            githubCreatedAt: new Date(repo.created_at),
            githubUpdatedAt: new Date(repo.updated_at),
          },
          create: {
            userProfileId: userId,
            githubRepoId: BigInt(repo.id),
            name: repo.name,
            fullName: repo.full_name,
            description: repo.description,
            htmlUrl: repo.html_url,
            homepage: repo.homepage,
            stars: repo.stargazers_count,
            forks: repo.forks_count,
            watchers: repo.watchers_count,
            openIssues: repo.open_issues_count,
            primaryLanguage: repo.language,
            languages: languages as any,
            topics: repo.topics,
            license: repo.license?.name,
            isPrivate: repo.private,
            isFork: repo.fork,
            isArchived: repo.archived,
            lastCommitAt: repo.pushed_at ? new Date(repo.pushed_at) : null,
            githubCreatedAt: new Date(repo.created_at),
            githubUpdatedAt: new Date(repo.updated_at),
          },
        });
      })
    );

    // Delete repositories that no longer exist on GitHub
    const githubRepoIds = publicRepos.map(repo => BigInt(repo.id));
    await prisma.gitHubRepository.deleteMany({
      where: {
        userProfileId: userId,
        githubRepoId: {
          notIn: githubRepoIds,
        },
      },
    });

    // Convert BigInt to string for JSON serialization
    const serializedRepos = syncedRepos.map(repo => ({
      ...repo,
      githubRepoId: repo.githubRepoId.toString(),
    }));

    res.status(200).json({
      message: "Repositories synced successfully",
      count: syncedRepos.length,
      repositories: serializedRepos,
    });
  } catch (error) {
    console.error("[Sync Repositories Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to sync repositories");
  }
};

/**
 * Gets all repositories for the authenticated user
 * GET /api/repositories
 */
export const getRepositories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const repositories = await prisma.gitHubRepository.findMany({
      where: { userProfileId: userId },
      include: {
        repositorySkills: {
          include: {
            skill: true,
          },
        },
      },
      orderBy: [
        { isFeatured: 'desc' },
        { displayOrder: 'asc' },
        { stars: 'desc' },
      ],
    });

    // Convert BigInt to string for JSON serialization
    const serializedRepos = repositories.map(repo => ({
      ...repo,
      githubRepoId: repo.githubRepoId.toString(),
    }));

    res.status(200).json({
      repositories: serializedRepos,
    });
  } catch (error) {
    console.error("[Get Repositories Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to fetch repositories");
  }
};

/**
 * Gets featured repositories for a specific user (public endpoint)
 * GET /api/repositories/featured/:userId
 */
export const getFeaturedRepositories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    const repositories = await prisma.gitHubRepository.findMany({
      where: {
        userProfileId: userId,
        isFeatured: true,
      },
      include: {
        repositorySkills: {
          include: {
            skill: true,
          },
        },
      },
      orderBy: [
        { displayOrder: 'asc' },
        { stars: 'desc' },
      ],
    });

    // Convert BigInt to string for JSON serialization
    const serializedRepos = repositories.map(repo => ({
      ...repo,
      githubRepoId: repo.githubRepoId.toString(),
    }));

    res.status(200).json({
      repositories: serializedRepos,
    });
  } catch (error) {
    console.error("[Get Featured Repositories Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to fetch featured repositories");
  }
};

/**
 * Updates repository settings (featured status, display order)
 * PATCH /api/repositories/:repositoryId
 */
export const updateRepository = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }
    const { repositoryId } = req.params;
    const { isFeatured, displayOrder } = req.body;

    // Verify repository belongs to user
    const repository = await prisma.gitHubRepository.findFirst({
      where: {
        id: repositoryId,
        userProfileId: userId,
      },
    });

    if (!repository) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Repository not found");
      return;
    }

    // Update repository
    const updated = await prisma.gitHubRepository.update({
      where: { id: repositoryId },
      data: {
        ...(isFeatured !== undefined && { isFeatured }),
        ...(displayOrder !== undefined && { displayOrder }),
      },
      include: {
        repositorySkills: {
          include: {
            skill: true,
          },
        },
      },
    });

    // Convert BigInt to string for JSON serialization
    const serializedRepo = {
      ...updated,
      githubRepoId: updated.githubRepoId.toString(),
    };

    res.status(200).json({
      message: "Repository updated successfully",
      repository: serializedRepo,
    });
  } catch (error) {
    console.error("[Update Repository Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to update repository");
  }
};

/**
 * Bulk update featured repositories
 * POST /api/repositories/featured/bulk
 */
export const bulkUpdateFeatured = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }
    const { featuredRepoIds } = req.body;

    if (!Array.isArray(featuredRepoIds)) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "featuredRepoIds must be an array");
      return;
    }

    // Unfeatured all repos first
    await prisma.gitHubRepository.updateMany({
      where: { userProfileId: userId },
      data: { isFeatured: false, displayOrder: null },
    });

    // Feature selected repos
    await Promise.all(
      featuredRepoIds.map((repoId, index) =>
        prisma.gitHubRepository.updateMany({
          where: {
            id: repoId,
            userProfileId: userId,
          },
          data: {
            isFeatured: true,
            displayOrder: index,
          },
        })
      )
    );

    const repositories = await prisma.gitHubRepository.findMany({
      where: { userProfileId: userId },
      include: {
        repositorySkills: {
          include: {
            skill: true,
          },
        },
      },
      orderBy: [
        { isFeatured: 'desc' },
        { displayOrder: 'asc' },
        { stars: 'desc' },
      ],
    });

    // Convert BigInt to string for JSON serialization
    const serializedRepos = repositories.map(repo => ({
      ...repo,
      githubRepoId: repo.githubRepoId.toString(),
    }));

    res.status(200).json({
      message: "Featured repositories updated successfully",
      repositories: serializedRepos,
    });
  } catch (error) {
    console.error("[Bulk Update Featured Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to update featured repositories");
  }
};

/**
 * Links a skill to a repository
 * POST /api/repositories/:repositoryId/skills
 */
export const linkSkillToRepository = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }
    const { repositoryId } = req.params;
    const { skillId } = req.body;

    if (!skillId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "skillId is required");
      return;
    }

    // Verify repository belongs to user
    const repository = await prisma.gitHubRepository.findFirst({
      where: {
        id: repositoryId,
        userProfileId: userId,
      },
    });

    if (!repository) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Repository not found");
      return;
    }

    // Verify skill belongs to user
    const skill = await prisma.skill.findFirst({
      where: {
        id: skillId,
        userId,
      },
    });

    if (!skill) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Skill not found");
      return;
    }

    // Create link
    const link = await prisma.repositorySkill.create({
      data: {
        repositoryId,
        skillId,
      },
      include: {
        skill: true,
        repository: true,
      },
    });

    res.status(201).json({
      message: "Skill linked to repository successfully",
      link,
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      sendErrorResponse(res, 409, "DUPLICATE_ENTRY", "Skill already linked to this repository");
      return;
    }
    console.error("[Link Skill To Repository Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to link skill to repository");
  }
};

/**
 * Unlinks a skill from a repository
 * DELETE /api/repositories/:repositoryId/skills/:skillId
 */
export const unlinkSkillFromRepository = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }
    const { repositoryId, skillId } = req.params;

    // Verify repository belongs to user
    const repository = await prisma.gitHubRepository.findFirst({
      where: {
        id: repositoryId,
        userProfileId: userId,
      },
    });

    if (!repository) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Repository not found");
      return;
    }

    // Delete link
    await prisma.repositorySkill.deleteMany({
      where: {
        repositoryId,
        skillId,
      },
    });

    res.status(200).json({
      message: "Skill unlinked from repository successfully",
    });
  } catch (error) {
    console.error("[Unlink Skill From Repository Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to unlink skill from repository");
  }
};
