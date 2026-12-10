/* HireNest – front-end demo. Data is kept in localStorage (no real backend).
   Replace the db/save() calls with API requests when you connect a server. */

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('show'); setTimeout(() => e.classList.remove('show'), 2200); };

/* ---------- Data ---------- */
const SEED_JOBS = [
  {id:1, title:'Frontend Developer', co:'Pixel Labs', loc:'Kolkata', skills:['html','css','javascript','react']},
  {id:2, title:'Data Analyst', co:'Insight Corp', loc:'Remote', skills:['python','sql','excel','statistics']},
  {id:3, title:'Backend Engineer', co:'CloudNest', loc:'Bengaluru', skills:['node','sql','api','javascript']},
  {id:4, title:'ML Engineer Intern', co:'NeuralWorks', loc:'Hyderabad', skills:['python','machine learning','numpy']},
  {id:5, title:'UI/UX Designer', co:'Studio Kora', loc:'Kolkata', skills:['figma','design','css']},
  {id:6, title:'Java Developer', co:'FinServe', loc:'Pune', skills:['java','spring','sql']}
];
const STATUSES = ['Applied', 'Under review', 'Shortlisted', 'Rejected'];

let db;
try { db = JSON.parse(localStorage.getItem('hirenest')); } catch (e) {}
db = db || {
  users: [{name:'Admin', email:'admin@jobportal.com', pass:'admin123', role:'admin', profile:{}}],
  jobs: SEED_JOBS, apps: {}, saved: {}, session: null, lastSync: null
};
const save = () => { try { localStorage.setItem('hirenest', JSON.stringify(db)); } catch (e) {} };

const me = () => db.users.find(u => u.email === db.session);
const myApps = () => db.apps[db.session] = db.apps[db.session] || [];
const mySaved = () => db.saved[db.session] = db.saved[db.session] || [];
const skillsOf = u => (u.profile?.skills || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
const match = (job, u) => {
  const have = skillsOf(u); if (!have.length) return 0;
  return Math.round(job.skills.filter(s => have.includes(s)).length / job.skills.length * 100);
};

/* ---------- Auth ---------- */
document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === t));
  $('#signinForm').hidden = t.dataset.tab !== 'signin';
  $('#signupForm').hidden = t.dataset.tab !== 'signup';
});

$('#signinForm').onsubmit = e => {
  e.preventDefault();
  const email = $('#siEmail').value.trim().toLowerCase(), pass = $('#siPass').value, role = $('#siRole').value;
  const u = db.users.find(x => x.email === email && x.pass === pass);
  if (!email || !pass) return $('#siMsg').textContent = 'Enter your email and password.';
  if (!u) return $('#siMsg').textContent = 'Email or password is incorrect.';
  if (u.role !== role) return $('#siMsg').textContent = `This account is not a${role === 'admin' ? 'n admin' : ' job seeker'} account.`;
  db.session = u.email; save(); $('#siMsg').textContent = ''; enter();
};

$('#signupForm').onsubmit = e => {
  e.preventDefault();
  const name = $('#suName').value.trim(), email = $('#suEmail').value.trim().toLowerCase();
  const p1 = $('#suPass').value, p2 = $('#suPass2').value, m = $('#suMsg');
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return m.textContent = 'Enter your name and a valid email.';
  if (p1.length < 6) return m.textContent = 'Password needs at least 6 characters.';
  if (p1 !== p2) return m.textContent = 'Passwords do not match.';
  if (db.users.some(u => u.email === email)) return m.textContent = 'An account with this email already exists. Sign in instead.';
  db.users.push({name, email, pass:p1, role:'user', profile:{name, email}});
  db.session = email; save(); m.textContent = ''; e.target.reset(); enter();
};

$('#logoutBtn').onclick = () => { db.session = null; save(); $('#app').hidden = true; $('#auth').hidden = false; };
$('#burger').onclick = () => $('#sidebar').classList.toggle('open');

/* ---------- Menus ---------- */
const MENUS = {
  user: [['dashboard','Dashboard'],['profile','My Profile'],['find','Find Jobs'],['recommended','Recommended Jobs'],
         ['applications','My Applications'],['saved','Saved Jobs'],['notifications','Notifications'],['settings','Settings']],
  admin: [['dashboard','Dashboard'],['users','Manage Users'],['jobs','Manage Jobs'],['sync','Job Synchronization'],
          ['ml','ML Recommendation Analytics'],['reports','Report & Analytics'],['settings','Settings']]
};
let current = 'dashboard', query = '';

function enter() {
  $('#auth').hidden = true; $('#app').hidden = false;
  $('#who').textContent = `${me().name} (${me().role === 'admin' ? 'Admin' : 'Job seeker'})`;
  go('dashboard');
}
function go(key) {
  current = key; query = '';
  $('#sidebar').classList.remove('open');
  const items = MENUS[me().role];
  $('#menu').innerHTML = items.map(([k, l]) => `<button data-k="${k}" class="${k === key ? 'active' : ''}">${l}</button>`).join('');
  $('#viewTitle').textContent = items.find(i => i[0] === key)[1];
  render();
}
$('#menu').onclick = e => { if (e.target.dataset.k) go(e.target.dataset.k); };

function render() {
  const u = me(), fn = (u.role === 'admin' ? ADMIN : USER)[current];
  $('#view').innerHTML = fn(u);
}

/* ---------- Shared pieces ---------- */
const card = (title, body) => `<div class="card"><h3>${title}</h3>${body}</div>`;
const jobCard = (j, u, mode) => {
  const applied = myApps().some(a => a.jobId === j.id), saved = mySaved().includes(j.id), m = match(j, u);
  return `<div class="card job"><div>
    <h3>${esc(j.title)}</h3><span class="muted">${esc(j.co)} · ${esc(j.loc)}</span><br>
    ${j.skills.map(s => `<span class="tag">${esc(s)}</span>`).join('')}${m ? `<span class="tag gold">${m}% match</span>` : ''}
    ${j.source ? `<span class="tag">via ${esc(j.source)}</span>` : ''}
  </div><div class="actions">
    ${/^https?:\/\//.test(j.url || '') ? `<a class="btn ghost sm" href="${esc(j.url)}" target="_blank" rel="noopener">View listing</a>` : ''}
    <button class="btn ghost sm" data-act="save" data-id="${j.id}">${saved ? 'Unsave' : 'Save'}</button>
    <button class="btn sm" data-act="apply" data-id="${j.id}" ${applied ? 'disabled' : ''}>${applied ? 'Applied' : 'Apply'}</button>
  </div></div>`;
};
const empty = t => `<div class="card empty">${t}</div>`;

/* ---------- Job seeker views ---------- */
const USER = {
  dashboard() {
    const a = myApps(), total = a.length, replied = a.filter(x => x.status !== 'Applied').length;
    const rate = total ? Math.round(replied / total * 100) : 0;
    const status = STATUSES.map(s => {
      const n = a.filter(x => x.status === s).length;
      return `<div class="row"><span>${s}</span><b>${n}</b></div><div class="bar"><i style="width:${total ? n / total * 100 : 0}%"></i></div>`;
    }).join('');
    return `<div class="stats">
      ${card('Applications sent', `<div class="big">${total}</div><p class="muted">Jobs you have applied to</p>`)}
      ${card('Response rate', `<div class="big">${rate}%</div><p class="muted">${replied} of ${total} got a reply</p>`)}
    </div>${card('Application status', total ? status : '<p class="muted">Apply to a job in Find Jobs to start tracking.</p>')}`;
  },
  profile(u) {
    const p = u.profile || {}, f = (id, l, ph = '') => `<label>${l}<input id="p_${id}" value="${esc(p[id])}" placeholder="${ph}"></label>`;
    const ta = (id, l, ph) => `<label>${l}<textarea id="p_${id}" rows="3" placeholder="${ph}">${esc(p[id])}</textarea></label>`;
    return `${card('Basic details', `<div class="grid2">${f('name','Name')}${f('location','Location')}${f('email','Email')}${f('phone','Phone number')}</div>`)}
    ${card('Education details', `<div class="grid2">${f('college','College name')}${f('qualification','Qualification')}${f('cgpa','CGPA')}${f('specialization','Specialization')}</div>`)}
    ${card('Skills', f('skills', 'Separate skills with commas', 'html, css, python'))}
    ${card('Languages known', f('languages', 'Separate languages with commas', 'English, Bengali, Hindi'))}
    ${card('Internships', ta('internships', 'Company, role and duration', ''))}
    ${card('Projects', ta('projects', 'Project names and what you built', ''))}
    ${card('Resume', `<input type="file" id="p_resumeFile" accept=".pdf,.doc,.docx"><p class="muted">Current file: ${esc(p.resume || 'none uploaded')}</p>`)}
    <button class="btn" data-act="saveProfile">Save profile</button>`;
  },
  find() {
    const q = query.toLowerCase();
    const list = db.jobs.filter(j => !q || (j.title + j.co + j.loc + j.skills.join(' ')).toLowerCase().includes(q));
    return `<div class="search"><input id="q" placeholder="Search by title, company, location or skill" value="${esc(query)}">
      <button class="btn" data-act="search">Search</button></div>
      ${list.length ? list.map(j => jobCard(j, me())).join('') : empty('No jobs match your search. Try a different keyword.')}`;
  },
  recommended(u) {
    if (!skillsOf(u).length) return empty('Add your skills in My Profile to see jobs matched to them.');
    const list = db.jobs.map(j => ({j, m: match(j, u)})).filter(x => x.m > 0).sort((a, b) => b.m - a.m);
    return `<p class="muted">Jobs ranked by how well they match your skills.</p>` +
      (list.length ? list.map(x => jobCard(x.j, u)).join('') : empty('No matches yet. Add more skills to your profile.'));
  },
  applications() {
    const a = myApps();
    if (!a.length) return empty('You have not applied to any jobs yet.');
    return card('Your applications', `<div class="tablewrap"><table><tr><th>Job</th><th>Company</th><th>Applied on</th><th>Status</th></tr>
      ${a.map(x => { const j = db.jobs.find(j => j.id === x.jobId); return j ? `<tr><td>${esc(j.title)}</td><td>${esc(j.co)}</td><td>${esc(x.date)}</td><td>${x.status}</td></tr>` : ''; }).join('')}</table></div>`);
  },
  saved(u) {
    const list = db.jobs.filter(j => mySaved().includes(j.id));
    return list.length ? list.map(j => jobCard(j, u)).join('') : empty('No saved jobs. Select Save on any job to keep it here.');
  },
  notifications() {
    const n = [...myApps().map(x => `Your application for “${(db.jobs.find(j => j.id === x.jobId) || {}).title}” is ${x.status.toLowerCase()}.`),
      ...(skillsOf(me()).length ? [] : ['Add your skills to get job recommendations.'])];
    return n.length ? n.map(t => `<div class="card">${esc(t)}</div>`).join('') : empty('You are all caught up.');
  },
  settings: u => settingsView(u)
};

/* ---------- Admin views ---------- */
const ADMIN = {
  dashboard() {
    const seekers = db.users.filter(u => u.role === 'user').length, apps = Object.values(db.apps).flat().length;
    return `<div class="stats">
      ${card('Registered users', `<div class="big">${seekers}</div>`)}
      ${card('Active jobs', `<div class="big">${db.jobs.length}</div>`)}
      ${card('Applications received', `<div class="big">${apps}</div>`)}
    </div>${card('Latest jobs', db.jobs.slice(-4).reverse().map(j => `<div class="row" style="margin-bottom:.5rem"><span>${esc(j.title)} · ${esc(j.co)}</span><span class="muted">${esc(j.loc)}</span></div>`).join(''))}`;
  },
  users() {
    const rows = db.users.filter(u => u.role === 'user').map(u =>
      `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${(db.apps[u.email] || []).length}</td>
       <td><button class="btn ghost sm" data-act="delUser" data-id="${esc(u.email)}">Remove</button></td></tr>`).join('');
    return rows ? card('All users', `<div class="tablewrap"><table><tr><th>Name</th><th>Email</th><th>Applications</th><th></th></tr>${rows}</table></div>`) : empty('No job seekers have signed up yet.');
  },
  jobs() {
    return `${card('Add a job manually', `<form id="jobForm"><div class="grid2">
      <label>Job title<input id="j_title" required></label><label>Company<input id="j_co" required></label>
      <label>Location<input id="j_loc" required></label><label>Skills (comma separated)<input id="j_skills" placeholder="python, sql"></label></div>
      <button class="btn" type="submit">Add job</button></form>`)}
    ${card('Manually added jobs', db.jobs.length ? `<div class="tablewrap"><table><tr><th>Title</th><th>Company</th><th>Location</th><th></th></tr>
      ${db.jobs.map(j => `<tr><td>${esc(j.title)}</td><td>${esc(j.co)}</td><td>${esc(j.loc)}</td><td><button class="btn ghost sm" data-act="delJob" data-id="${j.id}">Delete</button></td></tr>`).join('')}</table></div>` : '<p class="muted">No jobs yet.</p>')}`;
  },
  sync() {
    return card('Job synchronization', `<p>Pull the latest listings from Adzuna.</p>
      <div class="grid2"><label>Keyword<input id="sy_what" placeholder="e.g. python developer"></label>
      <label>Location<input id="sy_where" placeholder="e.g. Kolkata"></label></div>
      <p class="muted">Last sync: ${db.lastSync ? esc(db.lastSync) : 'never'}</p>
      <button class="btn" data-act="sync" id="syncBtn">Sync jobs now</button>`);
  },
  ml() {
    const seekers = db.users.filter(u => u.role === 'user' && skillsOf(u).length);
    if (!seekers.length) return empty('No users have added skills yet, so there is nothing to analyse.');
    const rows = db.jobs.map(j => {
      const ms = seekers.map(u => match(j, u)), good = ms.filter(m => m >= 50).length;
      return `<div class="row"><span>${esc(j.title)}</span><b>${good} of ${seekers.length} users match 50%+</b></div>
        <div class="bar"><i style="width:${good / seekers.length * 100}%"></i></div>`;
    }).join('');
    return card('Recommendation reach per job', rows);
  },
  reports() {
    const all = Object.values(db.apps).flat(), n = all.length;
    const rows = STATUSES.map(s => { const c = all.filter(a => a.status === s).length;
      return `<div class="row"><span>${s}</span><b>${c}</b></div><div class="bar"><i style="width:${n ? c / n * 100 : 0}%"></i></div>`; }).join('');
    return `<div class="stats">${card('Users', `<div class="big">${db.users.length - 1}</div>`)}${card('Jobs', `<div class="big">${db.jobs.length}</div>`)}${card('Applications', `<div class="big">${n}</div>`)}</div>
      ${card('Applications by status', rows)}<button class="btn ghost" data-act="export">Export report (CSV)</button>`;
  },
  settings: u => settingsView(u)
};

function settingsView(u) {
  return card('Account settings', `<label>Display name<input id="s_name" value="${esc(u.name)}"></label>
    <label>New password<input type="password" id="s_pass" autocomplete="new-password" placeholder="Leave blank to keep current"></label>
    <button class="btn" data-act="saveSettings">Save changes</button>`);
}

/* ---------- Actions (event delegation) ---------- */
$('#view').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, id = +b.dataset.id, u = me();
  if (act === 'apply') { myApps().push({jobId:id, status:'Applied', date:new Date().toLocaleDateString()}); save(); toast('Application sent'); render(); }
  else if (act === 'save') { const s = mySaved(), i = s.indexOf(id); i < 0 ? s.push(id) : s.splice(i, 1); save(); render(); }
  else if (act === 'search') { query = $('#q').value.trim(); render(); }
  else if (act === 'saveProfile') {
    ['name','location','email','phone','college','qualification','cgpa','specialization','skills','languages','internships','projects']
      .forEach(k => u.profile[k] = $('#p_' + k).value.trim());
    const f = $('#p_resumeFile').files[0]; if (f) u.profile.resume = f.name;
    save(); toast('Profile saved'); render();
  }
  else if (act === 'delUser') { db.users = db.users.filter(x => x.email !== b.dataset.id); delete db.apps[b.dataset.id]; save(); toast('User removed'); render(); }
  else if (act === 'delJob') { db.jobs = db.jobs.filter(j => j.id !== id); save(); toast('Job deleted'); render(); }
  else if (act === 'sync') {
    const what = $('#sy_what').value.trim(), where = $('#sy_where').value.trim();
    b.disabled = true; b.textContent = 'Syncing…';
    fetch('/api/adzuna?' + new URLSearchParams({what, where, limit: 30}))
      .then(r => r.json().then(d => { if (!r.ok) throw new Error(d.error || 'Sync failed.'); return d; }))
      .then(d => {
        const have = new Set(db.jobs.map(j => j.id));
        const fresh = d.jobs.filter(j => !have.has(j.id));
        db.jobs.push(...fresh);
        db.lastSync = new Date().toLocaleString(); save();
        toast(`${fresh.length} new jobs synced from Adzuna`); render();
      })
      .catch(err => { toast(err.message.includes('fetch') ? 'Start the server with npm start first.' : err.message); render(); });
  }
  else if (act === 'export') {
    const rows = [['User','Job','Status','Date']];
    Object.entries(db.apps).forEach(([em, list]) => list.forEach(a => rows.push([em, (db.jobs.find(j => j.id === a.jobId) || {}).title, a.status, a.date])));
    const url = URL.createObjectURL(new Blob([rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')], {type:'text/csv'}));
    Object.assign(document.createElement('a'), {href:url, download:'report.csv'}).click(); URL.revokeObjectURL(url);
  }
  else if (act === 'saveSettings') {
    const n = $('#s_name').value.trim(), p = $('#s_pass').value;
    if (n) u.name = n;
    if (p) { if (p.length < 6) return toast('Password needs at least 6 characters'); u.pass = p; }
    save(); $('#who').textContent = `${u.name} (${u.role === 'admin' ? 'Admin' : 'Job seeker'})`; toast('Settings saved');
  }
});
$('#view').addEventListener('submit', e => {
  if (e.target.id !== 'jobForm') return;
  e.preventDefault();
  db.jobs.push({id:Math.max(0, ...db.jobs.map(j => j.id)) + 1, title:$('#j_title').value.trim(), co:$('#j_co').value.trim(), loc:$('#j_loc').value.trim(),
    skills:$('#j_skills').value.toLowerCase().split(',').map(s => s.trim()).filter(Boolean)});
  save(); toast('Job added'); render();
});
$('#view').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'q') { query = e.target.value.trim(); render(); } });

/* ---------- Start ---------- */
if (db.session && me()) enter();
