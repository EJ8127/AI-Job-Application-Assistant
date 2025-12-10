// services/llm/schemas/applicationQuality.schema.ts
export const applicationQualitySchema = {
  type: "object",
  properties: {
    applicationQualityScore: {
      type: "number",
      description: "Overall application quality score (0-100)",
      minimum: 0,
      maximum: 100,
    },
    resumeQualityMetrics: {
      type: "object",
      properties: {
        score: {
          type: "number",
          description: "Resume quality score (0-100)",
          minimum: 0,
          maximum: 100,
        },
        matchedKeywords: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Keywords from job description found in resume",
        },
        missingKeywords: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Critical keywords missing from resume",
        },
        formattingIssues: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Formatting problems found in resume",
        },
        strengths: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Strong aspects of the resume",
        },
        weaknesses: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Areas for improvement in resume",
        },
      },
      required: [
        "score",
        "matchedKeywords",
        "missingKeywords",
        "formattingIssues",
        "strengths",
        "weaknesses",
      ],
    },
    coverLetterQualityMetrics: {
      type: "object",
      properties: {
        score: {
          type: "number",
          description: "Cover letter quality score (0-100)",
          minimum: 0,
          maximum: 100,
        },
        companyReferences: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Company-specific references found in cover letter",
        },
        tone: {
          type: "string",
          description:
            "Assessment of cover letter tone (e.g., 'professional', 'too casual')",
        },
        formattingIssues: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Formatting problems found in cover letter",
        },
        strengths: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Strong aspects of the cover letter",
        },
        weaknesses: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Areas for improvement in cover letter",
        },
      },
      required: [
        "score",
        "companyReferences",
        "tone",
        "formattingIssues",
        "strengths",
        "weaknesses",
      ],
    },
    alignmentMetrics: {
      type: "object",
      properties: {
        score: {
          type: "number",
          description: "Job alignment score (0-100)",
          minimum: 0,
          maximum: 100,
        },
        requirementsAddressed: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Job requirements that are addressed in the application",
        },
        requirementsMissing: {
          type: "array",
          items: {
            type: "string",
          },
          description: "Job requirements NOT addressed in the application",
        },
        consistencyCheck: {
          type: "string",
          description:
            "Assessment of consistency between resume and cover letter",
        },
      },
      required: [
        "score",
        "requirementsAddressed",
        "requirementsMissing",
        "consistencyCheck",
      ],
    },
    qualityFlags: {
      type: "array",
      items: {
        type: "object",
        properties: {
          severity: {
            type: "string",
            enum: ["critical", "high", "medium", "low"],
            description: "Severity level of the issue",
          },
          category: {
            type: "string",
            enum: [
              "typo",
              "grammar",
              "formatting",
              "content",
              "structure",
              "tone",
            ],
            description: "Category of the issue",
          },
          description: {
            type: "string",
            description: "Description of the issue",
          },
          location: {
            type: "string",
            description: "Where the issue is located (resume/cover letter)",
          },
          suggestion: {
            type: "string",
            description: "How to fix the issue",
          },
        },
        required: ["severity", "category", "description", "location", "suggestion"],
      },
      description: "Critical quality flags and issues",
    },
    improvementRecommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Brief, clear action item",
          },
          description: {
            type: "string",
            description: "Detailed explanation of what to do and why",
          },
          impact: {
            type: "string",
            enum: ["high", "medium", "low"],
            description: "Impact on quality score",
          },
          priority: {
            type: "string",
            enum: ["critical", "high", "medium", "low"],
            description: "Priority level for this recommendation",
          },
          estimatedTimeMinutes: {
            type: "number",
            description: "Estimated time to implement in minutes",
          },
          affectedDocument: {
            type: "string",
            enum: ["resume", "cover_letter", "both"],
            description: "Which document needs to be updated",
          },
        },
        required: [
          "title",
          "description",
          "impact",
          "priority",
          "estimatedTimeMinutes",
          "affectedDocument",
        ],
      },
      description: "Prioritized improvement recommendations",
    },
    comparisonStats: {
      type: "object",
      properties: {
        percentileRanking: {
          type: "number",
          description:
            "Estimated percentile ranking among similar applications (0-100)",
          minimum: 0,
          maximum: 100,
        },
        keyDifferentiators: {
          type: "array",
          items: {
            type: "string",
          },
          description: "What makes this application stand out or fall behind",
        },
        competitiveAdvantage: {
          type: "string",
          description: "Overall competitive advantage assessment",
        },
      },
      required: [
        "percentileRanking",
        "keyDifferentiators",
        "competitiveAdvantage",
      ],
    },
  },
  required: [
    "applicationQualityScore",
    "resumeQualityMetrics",
    "coverLetterQualityMetrics",
    "alignmentMetrics",
    "qualityFlags",
    "improvementRecommendations",
    "comparisonStats",
  ],
};
