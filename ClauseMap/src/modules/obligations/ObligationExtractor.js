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

function getDemoObligations() {
  return [
    {
      id: 'obl-1',
      description: 'Submit annual subscription payment as specified in the Order Form',
      clauseId: 'c5',
      dueDate: 'April 1, 2025',
      isRecurring: true,
      recurringSchedule: 'Annually',
      type: 'payment',
      priority: 'high',
      status: calculateStatus('April 1, 2025'),
      daysUntil: calculateDaysUntil('April 1, 2025')
    },
    {
      id: 'obl-2',
      description: 'Provide 90 days written notice to prevent automatic renewal of the Agreement',
      clauseId: 'c6',
      dueDate: 'October 3, 2025',
      isRecurring: false,
      recurringSchedule: null,
      type: 'notice',
      priority: 'critical',
      status: calculateStatus('October 3, 2025'),
      daysUntil: calculateDaysUntil('October 3, 2025')
    },
    {
      id: 'obl-3',
      description: 'Remedy any material breach within 30 days of receiving written notice',
      clauseId: 'c6',
      dueDate: null,
      isRecurring: false,
      recurringSchedule: null,
      type: 'compliance',
      priority: 'medium',
      status: 'upcoming',
      daysUntil: null
    },
    {
      id: 'obl-4',
      description: 'Submit quarterly usage and compliance reports to Provider',
      clauseId: 'c4',
      dueDate: 'April 1, 2025',
      isRecurring: true,
      recurringSchedule: 'Quarterly',
      type: 'reporting',
      priority: 'low',
      status: calculateStatus('April 1, 2025'),
      daysUntil: calculateDaysUntil('April 1, 2025')
    },
    {
      id: 'obl-5',
      description: 'Complete annual data protection compliance review and certification',
      clauseId: 'c9',
      dueDate: 'January 1, 2026',
      isRecurring: true,
      recurringSchedule: 'Annually',
      type: 'compliance',
      priority: 'medium',
      status: calculateStatus('January 1, 2026'),
      daysUntil: calculateDaysUntil('January 1, 2026')
    },
    {
      id: 'obl-6',
      description: 'Make renewal decision before automatic renewal takes effect',
      clauseId: 'c6',
      dueDate: 'October 3, 2025',
      isRecurring: false,
      recurringSchedule: null,
      type: 'renewal',
      priority: 'critical',
      status: calculateStatus('October 3, 2025'),
      daysUntil: calculateDaysUntil('October 3, 2025')
    }
  ];
}

export async function extractObligations(parsedContract, sessionToken) {
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify({
        text: JSON.stringify(parsedContract.clauses),
        mode: 'obligations'
      })
    });

    if (!response.ok) throw new Error('API error');

    const data = await response.json();
    const rawObligations = JSON.parse(data.result);

    if (!Array.isArray(rawObligations)) throw new Error('Response is not an array');

    return rawObligations.map((obl, index) => {
      const daysUntil = calculateDaysUntil(obl.dueDate);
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

      return {
        id: 'obl-' + index,
        description: obl.description,
        clauseId: obl.clauseId,
        dueDate: obl.dueDate || null,
        isRecurring: Boolean(obl.isRecurring),
        recurringSchedule: obl.recurringSchedule || null,
        type: obl.type,
        priority: obl.priority,
        status,
        daysUntil
      };
    });
  } catch (e) {
    return getDemoObligations();
  }
}
