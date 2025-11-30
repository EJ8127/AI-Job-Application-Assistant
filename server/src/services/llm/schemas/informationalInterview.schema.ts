export const outreachSchema = {
  type: "object",
  properties: {
    message: {
      type: "string",
      description: "The complete outreach message ready to send",
    },
  },
  required: ["message"],
};

export const preparationSchema = {
  type: "object",
  properties: {
    framework: {
      type: "string",
      description: "Complete preparation framework in markdown format with all sections",
    },
  },
  required: ["framework"],
};

export const followUpSchema = {
  type: "object",
  properties: {
    message: {
      type: "string",
      description: "The complete thank-you/follow-up message ready to send",
    },
  },
  required: ["message"],
};
