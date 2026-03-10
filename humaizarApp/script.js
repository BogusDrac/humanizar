const inputText = document.getElementById('inputText');
const outputText = document.getElementById('outputText');
const outputArea = document.getElementById('outputArea');
const emptyState = document.getElementById('emptyState');
const charCount = document.getElementById('charCount');
const humanizeBtn = document.getElementById('humanizeBtn');
const copyBtn = document.getElementById('copyBtn');
const statusText = document.getElementById('statusText');
const auditSection = document.getElementById('auditSection');
const tellsList = document.getElementById('tellsList');

inputText.addEventListener('input', () => {
  const len = inputText.value.length;
  charCount.textContent = len.toLocaleString() + ' chars';
});

let finalOutput = '';

async function humanize() {
  const text = inputText.value.trim();
  if (!text) {
    statusText.textContent = 'Paste some text first.';
    return;
  }

  humanizeBtn.classList.add('loading');
  humanizeBtn.disabled = true;
  copyBtn.classList.remove('visible');
  auditSection.classList.remove('visible');
  statusText.textContent = 'Analyzing AI patterns...';
  emptyState.style.display = 'none';
  outputText.className = 'output-text visible';
  outputText.innerHTML = '<span class="cursor"></span>';
  tellsList.innerHTML = '';
  finalOutput = '';

  const systemPrompt = `You are a writing editor that removes signs of AI-generated text and makes writing sound natural and human.

Your job:
1. Identify all AI writing patterns in the text
2. Rewrite the text to be genuinely human-sounding with real voice and personality
3. Then audit your rewrite for remaining AI tells
4. Produce a final clean version

Rules:
- Remove: significance inflation (testament, pivotal, evolving landscape), promotional language (groundbreaking, nestled, breathtaking), vague attributions (experts argue, industry observers), superficial -ing phrases, em dashes, rule-of-three patterns, synonym cycling (serves as / functions as / stands as), chatbot artifacts (Great question!, I hope this helps!), generic positive conclusions, excessive hedging
- Add: real voice, varied rhythm, specific details, opinions, first person when appropriate
- Preserve the core meaning

Respond ONLY in this exact JSON format (no markdown, no preamble):
{
  "draft": "your first rewrite here",
  "tells": ["tell 1", "tell 2", "tell 3"],
  "final": "your final clean version after auditing"
}

The "tells" array should list 3-6 specific remaining AI patterns you found in the draft (brief, like "overly tidy rhythm" or "no first-person voice"). Keep each tell under 6 words.`;

  const userPrompt = `Humanize this text:\n\n${text}`;

  try {
    const PROXY_URL = "https://YOUR-WORKER-NAME.YOUR-SUBDOMAIN.workers.dev/v1/messages";
    const response = await fetch(PROXY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 2000,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }]
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const rawText = data.content.map(b => b.text || '').join('');

    // Parse JSON
    let parsed;
    try {
      const clean = rawText.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(clean);
    } catch(e) {
      // Fallback: just show the raw output
      parsed = { final: rawText, tells: [], draft: '' };
    }

    finalOutput = parsed.final || parsed.draft || rawText;

    // Display output with paragraph formatting
    const paragraphs = finalOutput.split(/\n+/).filter(p => p.trim());
    outputText.innerHTML = paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('');

    // Show tells
    if (parsed.tells && parsed.tells.length > 0) {
      parsed.tells.forEach(tell => {
        const span = document.createElement('span');
        span.className = 'tell';
        span.textContent = tell;
        tellsList.appendChild(span);
      });
      auditSection.classList.add('visible');
    }

    copyBtn.classList.add('visible');
    statusText.textContent = 'Done.';

  } catch (err) {
    outputText.innerHTML = `<p style="color: var(--red); font-family: 'DM Mono', monospace; font-size: 13px;">Error: ${err.message}</p>`;
    statusText.textContent = 'Something went wrong.';
  } finally {
    humanizeBtn.classList.remove('loading');
    humanizeBtn.disabled = false;
  }
}

function copyOutput() {
  if (!finalOutput) return;
  navigator.clipboard.writeText(finalOutput).then(() => {
    const original = copyBtn.textContent;
    copyBtn.textContent = 'Copied ✓';
    setTimeout(() => { copyBtn.textContent = original; }, 1500);
  });
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Allow Cmd+Enter to submit
inputText.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') humanize();
});