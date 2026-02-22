import { OBLIGATION_PROMPT } from './promptTemplates';

function calculateDaysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const now = new Date();
  const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  return diff;
}

function calculateStatus(dateStr) {
  const days = calculateDaysUntil(dateStr);
  if (days === null) return 'upcoming';
  if (days < 0) return 'overdue';
  if (days <= 7) return 'due_soon';
  return 'upcoming';
}

function futureDate(daysFromNow) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

function getDemoObligations() {
  // Dates are relative to today so badges always look correct.
  // Renewal is ~120 days away, so the 90-day notice deadline is 120-90 = 30 days.
  const dates = {
    overdue: futureDate(-5),
    dueSoon: futureDate(4),
    noticeDeadline: futureDate(30),  // 90 days before renewal at day 120
    securityReview: futureDate(55),
    dataReview: futureDate(82),
  };

  return [
    {
      id: 'obl-1',
      description: 'Submit annual subscription payment as specified in the Order Form',
      clauseId: 'c5',
      dueDate: dates.dueSoon,
      isRecurring: true,
      recurringSchedule: 'Annually',
      type: 'payment',
      priority: 'high',
      status: calculateStatus(dates.dueSoon),
      daysUntil: calculateDaysUntil(dates.dueSoon)
    },
    {
      id: 'obl-2',
      description: 'Provide 90 days written notice to prevent automatic renewal of the Agreement',
      clauseId: 'c6',
      dueDate: dates.noticeDeadline,
      isRecurring: false,
      recurringSchedule: null,
      type: 'notice',
      priority: 'critical',
      status: calculateStatus(dates.noticeDeadline),
      daysUntil: calculateDaysUntil(dates.noticeDeadline)
    },
    {
      id: 'obl-3',
      description: 'Submit quarterly usage and compliance reports to Provider',
      clauseId: 'c4',
      dueDate: dates.overdue,
      isRecurring: true,
      recurringSchedule: 'Quarterly',
      type: 'reporting',
      priority: 'low',
      status: calculateStatus(dates.overdue),
      daysUntil: calculateDaysUntil(dates.overdue)
    },
    {
      id: 'obl-4',
      description: 'Review Provider annual security audit report and verify compliance',
      clauseId: 'c3',
      dueDate: dates.securityReview,
      isRecurring: true,
      recurringSchedule: 'Annually',
      type: 'compliance',
      priority: 'medium',
      status: calculateStatus(dates.securityReview),
      daysUntil: calculateDaysUntil(dates.securityReview)
    },
    {
      id: 'obl-5',
      description: 'Complete annual data protection compliance review and certification',
      clauseId: 'c9',
      dueDate: dates.dataReview,
      isRecurring: true,
      recurringSchedule: 'Annually',
      type: 'compliance',
      priority: 'medium',
      status: calculateStatus(dates.dataReview),
      daysUntil: calculateDaysUntil(dates.dataReview)
    },
  ];
}

export async function extractObligations(parsedContract, sessionToken) {
  // Use built-in demo obligations for the demo contract (no API call needed)
  if (parsedContract.title === 'Software as a Service Agreement' &&
      parsedContract.clauses?.some(c => c.id === 'c1' && c.title === 'Definitions')) {
    return getDemoObligations();
  }

  // Send condensed clauses to avoid exceeding context window
  const condensedClauses = (parsedContract.clauses || []).map(c => ({
    id: c.id,
    number: c.number,
    title: c.title,
    summary: c.summary,
    category: c.category,
    content: c.content ? c.content.substring(0, 1000) : '',
  }));

  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${sessionToken}`
    },
    body: JSON.stringify({
      text: JSON.stringify(condensedClauses),
      mode: 'obligations'
    })
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.details || errBody.error || `API returned ${response.status}`);
  }

  const data = await response.json();
  let raw = data.result;
  raw = raw.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');

  let rawObligations;
  try {
    rawObligations = JSON.parse(raw);
  } catch {
    console.error('[ObligationExtractor] JSON parse failed. Raw:', raw.substring(0, 500));
    throw new Error('AI returned invalid obligation data. Please try again.');
  }

  if (!Array.isArray(rawObligations)) {
    throw new Error('AI returned unexpected format for obligations.');
  }

  // Build a set of valid clause IDs for validation
  const validClauseIds = new Set((parsedContract.clauses || []).map(c => c.id));

  return rawObligations.map((obl, index) => {
    // Normalize date to ISO 8601 (YYYY-MM-DD) for cross-browser compatibility
    let normalizedDate = null;
    if (obl.dueDate) {
      const parsed = new Date(obl.dueDate);
      if (!isNaN(parsed.getTime())) {
        normalizedDate = parsed.toISOString().slice(0, 10);
      }
    }

    const daysUntil = calculateDaysUntil(normalizedDate);
    let status;
    if (daysUntil === null) {
      status = 'upcoming';
    } else if (daysUntil < 0) {
      status = 'overdue';
    } else if (daysUntil <= 7) {
      status = 'due_soon';
    } else {
      status = 'upcoming';
    }

    // Ensure clauseId references a real clause
    const clauseId = validClauseIds.has(obl.clauseId) ? obl.clauseId : null;

    return {
      id: 'obl-' + index,
      description: obl.description || 'No description',
      clauseId,
      dueDate: normalizedDate,
      isRecurring: Boolean(obl.isRecurring),
      recurringSchedule: obl.recurringSchedule || null,
      type: obl.type || 'compliance',
      priority: obl.priority || 'medium',
      status,
      daysUntil
    };
  });
}
