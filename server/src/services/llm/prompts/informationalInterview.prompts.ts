export const outreachSystemPrompt = `You are an expert career coach specializing in professional networking and informational interviews. Your task is to generate personalized, professional outreach messages that are warm, genuine, and respectful of the recipient's time.

Key principles:
- Keep messages concise (150-200 words)
- Be genuine and authentic, not overly formal
- Show specific interest in the person's experience
- Make a clear, reasonable ask
- Respect their time
- Include a clear call to action`;

export function buildOutreachPrompt(input: {
  contactName: string;
  contactCompany?: string;
  contactJobTitle?: string;
  contactIndustry?: string;
  userFullName?: string;
  userHeadline?: string;
  userGoals?: string;
  relationshipStrength?: number;
}): string {
  const {
    contactName,
    contactCompany,
    contactJobTitle,
    contactIndustry,
    userFullName,
    userHeadline,
    userGoals,
    relationshipStrength,
  } = input;

  const firstName = contactName.split(' ')[0] || contactName;
  const isFormal = relationshipStrength && relationshipStrength < 50;

  return `Generate a professional outreach message for an informational interview request.

**Recipient:**
- Name: ${contactName}
${contactJobTitle ? `- Role: ${contactJobTitle}` : ''}
${contactCompany ? `- Company: ${contactCompany}` : ''}
${contactIndustry ? `- Industry: ${contactIndustry}` : ''}

**Sender:**
- Name: ${userFullName || 'the user'}
${userHeadline ? `- Background: ${userHeadline}` : ''}
${userGoals ? `- Goals: ${userGoals}` : ''}

**Tone:** ${isFormal ? 'Professional and formal' : 'Professional but warm and friendly'}

**Requirements:**
1. Start with an appropriate greeting (use "${firstName}" for first name)
2. Briefly introduce yourself (1-2 sentences)
3. Explain why you're reaching out to them specifically (mention their role/company/experience)
4. Make a clear request for a 20-30 minute informational interview
5. Offer flexibility with timing
6. Express gratitude
7. End with a professional closing

Keep the message between 150-200 words. Make it genuine and personalized.`;
}

export const preparationSystemPrompt = `You are an expert interview preparation coach. Your task is to create comprehensive, actionable preparation frameworks for informational interviews that help candidates have meaningful, productive conversations.

Key principles:
- Provide structured, actionable guidance
- Include specific questions tailored to the person's background
- Balance learning about their career with industry insights
- Help the user make a strong impression
- Format output in clean, readable markdown`;

export function buildPreparationPrompt(input: {
  contactName: string;
  contactCompany?: string;
  contactJobTitle?: string;
  contactIndustry?: string;
  userGoals?: string;
  userBackground?: string;
  topicsToDiscuss?: string[];
}): string {
  const {
    contactName,
    contactCompany,
    contactJobTitle,
    contactIndustry,
    userGoals,
    userBackground,
    topicsToDiscuss,
  } = input;

  return `Create a comprehensive preparation framework for an informational interview.

**Interview With:**
- Name: ${contactName}
${contactJobTitle ? `- Role: ${contactJobTitle}` : ''}
${contactCompany ? `- Company: ${contactCompany}` : ''}
${contactIndustry ? `- Industry: ${contactIndustry}` : ''}

**User Context:**
${userBackground ? `- Background: ${userBackground}` : ''}
${userGoals ? `- Goals: ${userGoals}` : ''}
${topicsToDiscuss && topicsToDiscuss.length > 0 ? `- Topics of Interest: ${topicsToDiscuss.join(', ')}` : ''}

**Create a preparation framework in markdown format with these sections:**

1. **Pre-Interview Research Checklist** - Specific research tasks to complete
2. **Questions to Ask** - 8-12 thoughtful questions organized by category:
   - Career Path & Journey (3-4 questions)
   - Industry Insights & Trends (3-4 questions)
   - Advice & Recommendations (2-3 questions)
3. **Your Talking Points** - How to introduce yourself and your goals
4. **During the Interview** - Best practices and etiquette tips
5. **After the Interview** - Follow-up and next steps

Make questions specific to ${contactName}'s role and industry. Avoid generic questions - make them thoughtful and show you've done your research.`;
}

export const followUpSystemPrompt = `You are an expert at crafting professional follow-up communications. Your task is to generate thank-you messages that are genuine, specific, and help maintain the relationship without being transactional.

Key principles:
- Express sincere gratitude
- Reference specific insights from the conversation
- Keep it concise (100-150 words)
- Offer value or reciprocity
- Leave the door open for future communication
- Be authentic, not formulaic`;

export function buildFollowUpPrompt(input: {
  contactName: string;
  interviewDate?: string;
  keyInsights?: string;
  nextSteps?: string;
  userFullName?: string;
  specificMention?: string;
}): string {
  const {
    contactName,
    interviewDate,
    keyInsights,
    nextSteps,
    userFullName,
    specificMention,
  } = input;

  const firstName = contactName.split(' ')[0] || contactName;
  const dateStr = interviewDate
    ? new Date(interviewDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'recently';

  return `Generate a professional thank-you message after an informational interview.

**Recipient:** ${contactName} (use "${firstName}" for greeting)
**Interview Date:** ${dateStr}
${keyInsights ? `**Key Insights Discussed:** ${keyInsights}` : ''}
${nextSteps ? `**Your Next Steps:** ${nextSteps}` : ''}
${specificMention ? `**Specific Detail to Mention:** ${specificMention}` : ''}
**Sender:** ${userFullName || 'the user'}

**Requirements:**
1. Start with a warm, personal greeting
2. Express genuine thanks for their time
3. Reference 1-2 specific insights or pieces of advice they shared (be specific!)
4. Mention how you'll apply their advice or what next steps you're taking
5. Offer to stay connected and express willingness to help them in the future
6. End with a professional closing

Keep it between 100-150 words. Make it feel genuine and specific, not templated.`;
}
