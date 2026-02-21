import { PARSE_PROMPT } from './promptTemplates';
import { validateContractSchema } from './schemaValidator';
import { DEMO_CONTRACT } from './fallbackData';

let usedFallback = false;

export async function parseContract(text, sessionToken) {
  usedFallback = false;
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify({ text, mode: 'parse' })
    });

    if (!response.ok) throw new Error('API error');

    const data = await response.json();
    const parsed = JSON.parse(data.result);
    const { valid } = validateContractSchema(parsed);

    if (valid) return parsed;
    throw new Error('Invalid schema');
  } catch (e) {
    usedFallback = true;
    return DEMO_CONTRACT;
  }
}

export function isUsingFallback() {
  return usedFallback;
}
