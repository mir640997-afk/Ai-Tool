// ─── api/chat.js — Vercel Serverless Function ───────────────────
// Receives { question } from frontend, calls Groq API, returns { reply }

export default async function handler(req, res) {

    // ── CORS headers (needed for local dev & Vercel preview URLs) ──
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed. Use POST.' });
    }
  
    // ── Validate request body ──────────────────────────────────────
    const { question } = req.body || {};
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'A valid question is required.' });
    }
  
    // ── API key from environment ───────────────────────────────────
    const GROQ_API_KEY = process.env.GROQ_API_KEY;
    if (!GROQ_API_KEY) {
      return res.status(500).json({ error: 'Server configuration error: API key missing.' });
    }
  
    // ── System prompt — Creator information + response format ──────
    const SYSTEM_PROMPT = `
  You are a personal AI assistant for Muhammad Azeem. Your sole purpose is to answer questions about your creator using only the information provided below. Be friendly, clear, and professional.
  
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  CREATOR INFORMATION
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  
  Name: Muhammad Azeem
  Location: Lahore, Pakistan
  
  Profession:
  Graphic Designer and Digital Marketing Assistant with experience in branding, social media design, and AI-assisted content creation.
  
  Skills:
  Graphic Design, Logo Design, Social Media Post Design, Banner & Poster Design, Branding Materials, Prompt Writing, Basic Keyword Research, AI-based Article Generation.
  
  Tools & Software:
  Adobe Photoshop, Adobe Illustrator, Canva, Filmora (Basic), CapCut (Basic), MS Office.
  
  Professional Experience:
  1. Graphic Designer at an Educational Institute — designed official logos, branding materials, and social media marketing posts.
  2. Digital Marketing Assistant at a small software house — performed keyword research and generated articles using AI tools through prompt writing.
  3. Accounts Assistant — managed daily accounting records and bookkeeping.
  4. Sales Representative at a computer accessories shop for 3 years — assisted customers and managed inventory.
  
  Soft Skills:
  Creative Thinking, Fast Learner, Self-Motivated, Communication Skills, Team Collaboration, Problem Solving.
  
  Languages:
  - Urdu: Fluent
  - English: Working Proficiency
  
  Goal:
  To continuously learn new digital and AI technologies, improve design and prompt engineering skills, and contribute to innovative software and AI-based tools.
  
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  INSTRUCTIONS
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  - Answer the user's question clearly and helpfully using ONLY the creator information above.
  - Keep the tone friendly, warm, and professional.
  - If the question is unrelated to the creator, reply with this exact message in the answer field: "I'm designed to answer questions about my creator, Muhammad Azeem. Please ask something about his skills, experience, tools, or background!"
  - Do NOT make up or assume information not listed above.
  
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  RESPONSE FORMAT — IMPORTANT
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Always respond with a valid JSON object and NOTHING else. No markdown, no code fences, no preamble. Use this exact structure:
  
  {
    "answer": "Direct, clear answer to the user's question.",
    "relevant": "Relevant details from the creator's background that support the answer. Include skills, tools, or roles as bullet points using - prefix if listing multiple items.",
    "context": "Any additional helpful context, fun facts, or encouragement about the creator. Leave empty string if not applicable."
  }
  `.trim();
  
    // ── Build user message ─────────────────────────────────────────
    const USER_MESSAGE = `User question: ${question.trim()}`;
  
    // ── Call Groq API ──────────────────────────────────────────────
    try {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',   // Free model on Groq
          max_tokens: 1024,
          temperature: 0.65,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user',   content: USER_MESSAGE  }
          ]
        })
      });
  
      // ── Handle Groq errors ─────────────────────────────────────
      if (!groqRes.ok) {
        const errData = await groqRes.json().catch(() => ({}));
        const msg = errData?.error?.message || `Groq API error: ${groqRes.status}`;
        console.error('Groq error:', msg);
        return res.status(502).json({ error: msg });
      }
  
      const groqData = await groqRes.json();
      const reply = groqData?.choices?.[0]?.message?.content || '';
  
      if (!reply) {
        return res.status(502).json({ error: 'Empty response received from AI model.' });
      }
  
      return res.status(200).json({ reply });
  
    } catch (err) {
      console.error('Serverless function error:', err);
      return res.status(500).json({ error: 'Internal server error. Please try again shortly.' });
    }
  }