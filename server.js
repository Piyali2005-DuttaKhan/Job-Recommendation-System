// Run: npm install && npm start  → open http://localhost:3000
require('dotenv').config();
const express = require('express');
const path = require('path');

const { ADZUNA_APP_ID, ADZUNA_APP_KEY, PORT = 3000 } = process.env;
const COUNTRY = 'in'; // Adzuna country code (India). Change to 'gb', 'us', etc. if needed.

const app = express();

// Serve only the three front-end files (so .env and server.js are never exposed)
['index.html', 'style.css', 'script.js'].forEach(f =>
  app.get(f === 'index.html' ? ['/', '/index.html'] : '/' + f, (req, res) => res.sendFile(path.join(__dirname, f)))
);

// Adzuna has no "skills" field, so we pick known skills out of the title + description
const SKILLS = ['html','css','javascript','react','node','python','java','spring','sql','excel','statistics',
  'machine learning','numpy','pandas','api','figma','design','testing','aws','docker','git','angular','typescript','php','c++'];
const findSkills = text => {
  const t = ' ' + text.toLowerCase() + ' ';
  return SKILLS.filter(s => t.includes(s));
};

app.get('/api/adzuna', async (req, res) => {
  if (!ADZUNA_APP_ID || !ADZUNA_APP_KEY)
    return res.status(500).json({ error: 'Adzuna keys are missing in the .env file.' });

  const params = new URLSearchParams({
    app_id: ADZUNA_APP_ID,
    app_key: ADZUNA_APP_KEY,
    results_per_page: String(Math.min(parseInt(req.query.limit) || 20, 50)),
    'content-type': 'application/json'
  });
  if (req.query.what) params.set('what', String(req.query.what));
  if (req.query.where) params.set('where', String(req.query.where));
  const page = Math.max(1, parseInt(req.query.page) || 1);

  try {
    const r = await fetch(`https://api.adzuna.com/v1/api/jobs/${COUNTRY}/search/${page}?${params}`);
    if (!r.ok) return res.status(r.status).json({ error: `Adzuna returned status ${r.status}.` });
    const data = await r.json();
    const jobs = (data.results || []).map(j => ({
      id: Number(j.id),
      title: j.title,
      co: j.company?.display_name || 'Company not listed',
      loc: j.location?.display_name || 'India',
      skills: findSkills(`${j.title} ${j.description || ''}`),
      url: j.redirect_url,
      source: 'Adzuna'
    }));
    res.json({ count: data.count, jobs });
  } catch (err) {
    res.status(502).json({ error: 'Could not reach Adzuna. Check your internet connection.' });
  }
});

app.listen(PORT, () => console.log(`HireNest running at http://localhost:${PORT}`));