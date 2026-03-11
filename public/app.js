// ─── CONFIG ──────────────────────────────────────────────────────
// ✅ Paste your Groq API key here for local testing
// ⚠️  Before deploying to Vercel, revert to /api/chat serverless version
const GROQ_API_KEY = 'your_groq_api_key_here';';
const GROQ_MODEL   = 'llama-3.3-70b-versatile';

// ─── SYSTEM PROMPT ───────────────────────────────────────────────
const SYSTEM_PROMPT = `
You are a personal AI assistant for Muhammad Azeem. Your sole purpose is to answer questions about your creator using only the information provided below. Be friendly, clear, and professional.

CREATOR INFORMATION
Name: Muhammad Azeem
Location: Lahore, Pakistan
Profession: Graphic Designer and Digital Marketing Assistant with experience in branding, social media design, and AI-assisted content creation.
Skills: Graphic Design, Logo Design, Social Media Post Design, Banner & Poster Design, Branding Materials, Prompt Writing, Basic Keyword Research, AI-based Article Generation.
Tools: Adobe Photoshop, Adobe Illustrator, Canva, Filmora (Basic), CapCut (Basic), MS Office.
Experience:
1. Graphic Designer at an Educational Institute
2. Digital Marketing Assistant at a software house
3. Accounts Assistant
4. Sales Representative at a computer accessories shop (3 years)
Soft Skills: Creative Thinking, Fast Learner, Self-Motivated, Communication Skills, Team Collaboration, Problem Solving.
Languages: Urdu (Fluent), English (Working Proficiency)
Goal: To continuously learn new digital and AI technologies, improve design and prompt engineering skills.

INSTRUCTIONS
- Answer ONLY questions related to Muhammad Azeem.
- If unrelated, put this in answer: "I'm designed to answer questions about my creator, Muhammad Azeem. Please ask about his skills, experience, tools, or background!"
- Keep tone friendly and professional.

RESPONSE FORMAT - respond ONLY with valid JSON, no markdown fences:
{"answer":"...","relevant":"...","context":"..."}
`.trim();

const questionEl      = document.getElementById('question');
const askBtn          = document.getElementById('askBtn');
const loadingState    = document.getElementById('loadingState');
const responseSection = document.getElementById('responseSection');
const errorBox        = document.getElementById('errorBox');
const errorMessage    = document.getElementById('errorMessage');
const charCount       = document.getElementById('charCount');
const responseTime    = document.getElementById('responseTime');
const blockAnswer     = document.getElementById('blockAnswer');
const blockRelevant   = document.getElementById('blockRelevant');
const blockContext    = document.getElementById('blockContext');
const blockFull       = document.getElementById('blockFull');
const answerContent   = document.getElementById('answerContent');
const relevantContent = document.getElementById('relevantContent');
const contextContent  = document.getElementById('contextContent');
const fullContent     = document.getElementById('fullContent');
const MAX_CHARS = 500;

questionEl.addEventListener('input', () => {
  const len = questionEl.value.length;
  charCount.textContent = `${len} / ${MAX_CHARS}`;
  if (len > MAX_CHARS) {
    charCount.style.color = '#f87171';
    questionEl.value = questionEl.value.slice(0, MAX_CHARS);
    charCount.textContent = `${MAX_CHARS} / ${MAX_CHARS}`;
  } else { charCount.style.color = ''; }
});

questionEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); askAssistant(); }
});

function show(el)  { el.style.display = ''; }
function hide(el)  { el.style.display = 'none'; }
function clear(el) { el.textContent = ''; }

function setLoading(on) {
  if (on) { show(loadingState); hide(responseSection); hide(errorBox); askBtn.disabled = true; askBtn.querySelector('.btn-text').textContent = 'Thinking…'; }
  else { hide(loadingState); askBtn.disabled = false; askBtn.querySelector('.btn-text').textContent = 'Ask Assistant'; }
}

function showError(msg) { errorMessage.textContent = msg; show(errorBox); hide(responseSection); }
function formatTime() { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

function parseResponse(raw) {
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    return { answer: parsed.answer||'', relevant: parsed.relevant||'', context: parsed.context||'', full: '' };
  } catch (_) {
    return { answer: '', relevant: '', context: '', full: cleaned };
  }
}

function formatText(text) {
  let html = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>');
  const lines = html.split('\n'); let inList = false; const result = [];
  for (let line of lines) {
    const t = line.trim();
    if (/^[-•]\s+/.test(t)) { if (!inList) { result.push('<ul>'); inList = true; } result.push(`<li>${t.replace(/^[-•]\s+/,'')}</li>`); }
    else { if (inList) { result.push('</ul>'); inList = false; } if (t) result.push(`<p>${t}</p>`); }
  }
  if (inList) result.push('</ul>');
  return result.join('');
}

function renderSections(sections) {
  hide(blockAnswer); hide(blockRelevant); hide(blockContext); hide(blockFull);
  clear(answerContent); clear(relevantContent); clear(contextContent); clear(fullContent);
  if (sections.answer)   { answerContent.innerHTML   = formatText(sections.answer);   show(blockAnswer); }
  if (sections.relevant) { relevantContent.innerHTML = formatText(sections.relevant); show(blockRelevant); }
  if (sections.context)  { contextContent.innerHTML  = formatText(sections.context);  show(blockContext); }
  if (sections.full)     { fullContent.innerHTML     = formatText(sections.full);     show(blockFull); }
  responseTime.textContent = `Today at ${formatTime()}`;
  show(responseSection);
}

async function askAssistant() {
  const question = questionEl.value.trim();
  if (!question) { questionEl.focus(); questionEl.style.borderColor = 'rgba(248,113,113,0.5)'; setTimeout(() => { questionEl.style.borderColor = ''; }, 2000); return; }
  if (!GROQ_API_KEY || GROQ_API_KEY === 'your_groq_api_key_here') { showError('⚠️ Open app.js and replace "your_groq_api_key_here" with your real Groq API key from console.groq.com'); return; }
  setLoading(true); hide(errorBox);
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${GROQ_API_KEY}` },
      body: JSON.stringify({ model: GROQ_MODEL, max_tokens: 1024, temperature: 0.65,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: `User question: ${question}` }]
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error?.message || `Groq error: ${response.status}`);
    const raw = data?.choices?.[0]?.message?.content || '';
    if (!raw) throw new Error('Empty response. Please try again.');
    renderSections(parseResponse(raw));
    responseSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) { console.error(err); showError(err.message || 'Something went wrong. Please try again.'); }
  finally { setLoading(false); }
}

window.askAssistant = askAssistant;