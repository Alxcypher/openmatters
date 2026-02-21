function getDemoConflicts() {
  return [
    {
      id: 'conflict-1',
      severity: 'info',
      description: 'Both contracts define "Confidential Information" — definitions are compatible but use slightly different language.',
      contractA_clauseId: 'c1',
      contractB_clauseId: 'c1',
      category: 'definitions'
    },
    {
      id: 'conflict-2',
      severity: 'warning',
      description: 'Payment terms reference different billing cycles. Contract A specifies annual billing while Contract B implies quarterly payments.',
      contractA_clauseId: 'c5',
      contractB_clauseId: 'c5',
      category: 'payment'
    },
    {
      id: 'conflict-3',
      severity: 'conflict',
      description: 'Termination notice periods differ significantly. Contract A requires 90 days written notice while Contract B requires only 60 days, creating potential compliance risk.',
      contractA_clauseId: 'c6',
      contractB_clauseId: 'c6',
      category: 'termination'
    },
    {
      id: 'conflict-4',
      severity: 'warning',
      description: 'Liability caps are calculated differently. Contract A caps at 12 months of fees while Contract B caps at the total contract value.',
      contractA_clauseId: 'c8',
      contractB_clauseId: 'c8',
      category: 'liability'
    },
    {
      id: 'conflict-5',
      severity: 'info',
      description: 'Both contracts include data protection clauses referencing GDPR. Provisions are compatible.',
      contractA_clauseId: 'c9',
      contractB_clauseId: 'c9',
      category: 'general'
    }
  ];
}

export async function detectConflicts(contractA, contractB, sessionToken) {
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify({
        contractA: JSON.stringify(contractA.clauses),
        contractB: JSON.stringify(contractB.clauses),
        mode: 'conflicts'
      })
    });

    if (!response.ok) throw new Error('API error');

    const data = await response.json();
    const conflicts = JSON.parse(data.result);

    return conflicts.map((conflict, index) => ({
      ...conflict,
      id: 'conflict-' + index
    }));
  } catch (e) {
    return getDemoConflicts();
  }
}
