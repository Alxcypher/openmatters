// Rate limiting state (in-memory, resets per cold start)
const rateLimits = new Map();

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Validate auth token
  const authHeader = req.headers.authorization || '';
  const authToken = authHeader.replace('Bearer ', '');
  if (!authToken) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Rate limit: 10 requests per minute per session
  const now = Date.now();
  const windowStart = now - 60000;
  const requests = rateLimits.get(authToken) || [];
  const recent = requests.filter(t => t > windowStart);
  if (recent.length >= 10) {
    return res.status(429).json({ error: 'Rate limited. Maximum 10 requests per minute.' });
  }
  recent.push(now);
  rateLimits.set(authToken, recent);

  // Get API key from environment
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  const { text, mode, contractA, contractB } = req.body;

  // Build prompt based on mode
  let systemPrompt, userContent;

  if (mode === 'parse') {
    systemPrompt = `You are a contract analysis AI. Parse the following contract and return ONLY valid JSON with no markdown fences, no commentary, no explanation.

Return this exact structure:
{
  "title": "contract title",
  "parties": ["party1", "party2"],
  "effectiveDate": "date string",
  "clauses": [{
    "id": "c1", "number": "1", "title": "clause title", "content": "full clause text",
    "summary": "plain English summary in 1-2 sentences",
    "parentId": null, "children": [], "relatedClauses": ["c2"],
    "relationshipReasons": {"c2": "why these clauses are related"},
    "riskLevel": "low|medium|high",
    "category": "obligations|rights|definitions|termination|liability|confidentiality|general|payment|ip|dispute"
  }],
  "definitions": [{"term": "string", "definition": "string", "clauseId": "c1", "relatedTerms": ["string"]}],
  "keyDates": [{"date": "string", "description": "string"}],
  "criticalClauses": ["c5", "c6"]
}

Analyze every clause. Provide plain English summaries. Identify all defined terms. Flag high-risk clauses.`;
    userContent = text;
  } else if (mode === 'obligations') {
    systemPrompt = `You are a contract obligation extraction AI. Extract all time-bound obligations, deadlines, and recurring requirements from the contract clauses provided. Return ONLY a valid JSON array with no markdown fences.

Each item: { "description": "plain English description", "clauseId": "source clause ID", "dueDate": "specific date or null", "isRecurring": boolean, "recurringSchedule": "monthly|quarterly|annually|null", "type": "payment|notice|delivery|renewal|reporting|compliance", "priority": "low|medium|high|critical" }

Flag auto-renewal traps as critical priority.`;
    userContent = text;
  } else if (mode === 'conflicts') {
    systemPrompt = `You are a contract comparison AI. Compare two contracts' clauses and identify conflicts, overlaps, and dependencies. Return ONLY a valid JSON array with no markdown fences.

Each item: { "severity": "info|warning|conflict", "description": "plain English description of the issue", "contractA_clauseId": "clause ID from contract A", "contractB_clauseId": "clause ID from contract B", "category": "category of the conflict" }

Look for: conflicting terms, overlapping obligations, dependency chains, and incompatible definitions.`;
    userContent = `Contract A clauses:\n${contractA}\n\nContract B clauses:\n${contractB}`;
  } else {
    return res.status(400).json({ error: 'Invalid mode. Use: parse, obligations, or conflicts' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: 'user', content: userContent }]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return res.status(response.status).json({
        error: 'API request failed',
        details: errorData.error?.message || 'Unknown error'
      });
    }

    const data = await response.json();
    const content = data.content?.[0]?.text || '';

    return res.status(200).json({ result: content });
  } catch (error) {
    return res.status(500).json({ error: 'Analysis failed' });
  }
}
