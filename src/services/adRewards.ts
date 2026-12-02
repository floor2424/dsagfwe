/**
 * Modular Rewarded Ad & Survey Offerwall Service
 *
 * Designed with clean adapter hooks so real networks (Google IMA / AdSense,
 * AppLovin MAX, CPX Research, BitLabs, TheoremReach) can be plugged in without
 * rewriting any UI state.
 */

export interface AdCampaign {
  id: string;
  sponsor: string;
  headline: string;
  description: string;
  durationSeconds: number;
  rewardTokens: number;
  ctaLabel: string;
  ctaUrl: string;
  accentColor: string;
}

export interface SurveyQuestion {
  question: string;
  options: string[];
}

export interface SurveyOffer {
  id: string;
  title: string;
  providerLabel: string;
  estimatedTime: string;
  rewardTokens: number;
  questions: SurveyQuestion[];
}

export interface ExternalOfferwallAdapter {
  id: string;
  name: string;
  configured: boolean;
  buildEmbedUrl: (userId: string) => string | null;
}

export const AD_CAMPAIGNS: AdCampaign[] = [
  {
    id: 'ad-cloud-dev',
    sponsor: 'Sponsor Spotlight • DevTools',
    headline: 'Deploy Edge Apps in Seconds — Zero Idle Cost',
    description:
      'Push your Git repo and go global across 300+ edge locations with generous free-tier compute.',
    durationSeconds: 6,
    rewardTokens: 60,
    ctaLabel: 'Learn More',
    ctaUrl: 'https://github.com/tashfeenahmed/freellmapi',
    accentColor: '#8b5cf6',
  },
  {
    id: 'ad-freellm-router',
    sponsor: 'Featured Open Source • FreeLLMAPI',
    headline: 'Stack 87 Free LLM Providers Behind One /v1 Endpoint',
    description:
      'Automatic rate-limit tracking, smart routing, and instant provider failover for OpenAI-compatible apps.',
    durationSeconds: 10,
    rewardTokens: 120,
    ctaLabel: 'Star on GitHub',
    ctaUrl: 'https://github.com/tashfeenahmed/freellmapi',
    accentColor: '#38bdf8',
  },
];

export const SURVEY_OFFERS: SurveyOffer[] = [
  {
    id: 'survey-ai-habits',
    title: 'AI Model Preferences Pulse',
    providerLabel: 'Quick Research • 3 Questions',
    estimatedTime: '30 sec',
    rewardTokens: 150,
    questions: [
      {
        question: 'What do you use AI chat assistants for most often?',
        options: [
          'Coding & debugging',
          'Writing & content creation',
          'Research & learning',
          'Brainstorming & planning',
        ],
      },
      {
        question: 'Which matters more when choosing an AI model?',
        options: [
          'Deepest reasoning quality',
          'Instant response speed',
          'Long document context window',
          'Lowest token cost per prompt',
        ],
      },
      {
        question: 'How do you prefer to unlock free AI tokens?',
        options: [
          'Short 5–10s video ads',
          'Quick 3-question micro-surveys',
          'Daily check-in streaks',
          'A mix of all three',
        ],
      },
    ],
  },
  {
    id: 'survey-workflow',
    title: 'Developer & Creator Workflow Poll',
    providerLabel: 'Partner Insights • 3 Questions',
    estimatedTime: '45 sec',
    rewardTokens: 220,
    questions: [
      {
        question: 'Which device do you primarily chat from?',
        options: ['Desktop / Laptop browser', 'Mobile phone', 'Tablet', 'Both equally'],
      },
      {
        question: 'How many AI prompts do you typically send in a day?',
        options: ['1–10 prompts', '11–30 prompts', '31–100 prompts', '100+ power user'],
      },
      {
        question: 'Which attachment feature is most useful to you?',
        options: [
          'Code & CSV file analysis',
          'Screenshot / Vision analysis',
          'Side-by-side model comparison',
          'Exporting markdown reports',
        ],
      },
    ],
  },
];

export const PROMO_CODES: Record<string, number> = {
  FREELLM100: 250,
  WELCOME50: 100,
  AURACHAT: 150,
};

/**
 * Adapter registry for real external ad/survey offerwalls.
 * Set VITE_CPX_APP_ID or VITE_BITLABS_TOKEN in Vercel environment variables
 * to automatically activate live external survey walls alongside built-in rewards!
 */
export function getExternalOfferwallAdapters(): ExternalOfferwallAdapter[] {
  const cpxAppId = import.meta.env.VITE_CPX_APP_ID as string | undefined;
  const bitlabsToken = import.meta.env.VITE_BITLABS_TOKEN as string | undefined;

  return [
    {
      id: 'cpx-research',
      name: 'CPX Research Offerwall',
      configured: Boolean(cpxAppId),
      buildEmbedUrl: (userId: string) =>
        cpxAppId
          ? `https://offers.cpx-research.com/index.php?app_id=${encodeURIComponent(cpxAppId)}&ext_user_id=${encodeURIComponent(userId)}`
          : null,
    },
    {
      id: 'bitlabs',
      name: 'BitLabs Paid Surveys',
      configured: Boolean(bitlabsToken),
      buildEmbedUrl: (userId: string) =>
        bitlabsToken
          ? `https://web.bitlabs.ai/?token=${encodeURIComponent(bitlabsToken)}&uid=${encodeURIComponent(userId)}`
          : null,
    },
  ];
}
