const INTENTS = [
  { intent: 'research', pattern: /research|খুঁজে|তথ্য|তুলনা|competitor|প্রতিযোগী/i },
  { intent: 'monitor', pattern: /monitor|status|health|check|পরীক্ষা|অবস্থা|ভিজিটর|analytics/i },
  { intent: 'build', pattern: /build|create|add|develop|তৈরি|যোগ কর|নতুন tool|নতুন টুল/i },
  { intent: 'fix', pattern: /fix|bug|error|সমস্যা|ত্রুটি|ঠিক কর/i },
  { intent: 'explain', pattern: /explain|what is|কীভাবে|কি হলো|বুঝিয়ে/i },
];

export function classifyJarvisIntent(message) {
  const text = typeof message === 'string' ? message.trim().slice(0, 6000) : '';
  if (!text) return 'unknown';
  return INTENTS.find(({ pattern }) => pattern.test(text))?.intent || 'general';
}

/**
 * Creates a deterministic plan only. It never executes tools, writes files,
 * changes accounts, or treats model-generated text as authorization.
 */
export function createJarvisPlan(message, constraints = []) {
  const goal = typeof message === 'string' ? message.trim().slice(0, 500) : '';
  if (!goal) return { intent: 'unknown', goal: '', steps: [], approvalRequired: false };
  const intent = classifyJarvisIntent(goal);
  const stepsByIntent = {
    research: ['Define the question and scope.', 'Gather permitted, dated evidence.', 'Compare findings and disclose uncertainty.'],
    monitor: ['Read approved first-party status sources.', 'Separate observed facts from unavailable data.', 'Report failures and next checks.'],
    build: ['Write a scoped implementation proposal.', 'Request explicit owner approval before code or tool changes.', 'After approval, work on a feature branch and verify Preview.'],
    fix: ['Reproduce the issue with a safe test.', 'Propose the smallest isolated fix.', 'Request approval before source changes, then run tests and Preview checks.'],
    explain: ['Identify the concept and audience.', 'Explain with a practical example.', 'State assumptions or uncertainty.'],
    general: ['Clarify the expected outcome if needed.', 'Break the request into verifiable steps.', 'Verify and report only completed work.'],
  };
  const safeConstraints = Array.isArray(constraints)
    ? constraints.filter((item) => typeof item === 'string').slice(0, 8).map((item) => item.slice(0, 180))
    : [];
  return {
    intent,
    goal,
    steps: stepsByIntent[intent],
    constraints: safeConstraints,
    approvalRequired: ['build', 'fix'].includes(intent),
    execution: 'planning_only',
    note: 'A plan is not an authorization or proof of execution.',
  };
}
