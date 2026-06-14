let token = localStorage.getItem('token');
let socket = null;

function getToken() { return token; }
function setToken(t) { token = t; if (t) localStorage.setItem('token', t); else { localStorage.removeItem('token'); localStorage.removeItem('currentUser'); } }

function uid() { return Date.now().toString(36) + Math.random().toString(36).substr(2, 9); }
function ls(key, val) { if (val === undefined) { const d = localStorage.getItem('db_' + key); return d ? JSON.parse(d) : []; } localStorage.setItem('db_' + key, JSON.stringify(val)); }

function seedData() {
  if (ls('users').length > 0) return;
  const me = { id: uid(), name: 'Demo User', email: 'demo@test.com', password: '123456' };
  ls('users', [me]);
  const pid = uid();
  const bid = uid();
  ls('projects', [{ _id: pid, name: 'Sprint 1', description: 'Sample project with demo tasks', owner: me.id, members: [me.id], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }]);
  ls('boards', [{ _id: bid, name: 'Kanban Board', project: pid, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }]);
  const t1 = uid(), t2 = uid(), t3 = uid(), t4 = uid(), t5 = uid();
  ls('tasks', [
    { _id: t1, title: 'Design login page', description: 'Create wireframes for auth screens', status: 'done', priority: 'high', board: bid, assignee: me.id, order: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: t2, title: 'Implement drag-and-drop', description: 'Add HTML5 drag-and-drop for kanban columns', status: 'in-progress', priority: 'high', board: bid, assignee: null, order: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: t3, title: 'Write unit tests', description: 'Cover core API routes', status: 'in-progress', priority: 'medium', board: bid, assignee: me.id, order: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: t4, title: 'Set up CI/CD pipeline', description: 'GitHub Actions for auto-deploy', status: 'todo', priority: 'low', board: bid, assignee: null, order: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: t5, title: 'Add dark mode', description: 'CSS variables for theme switching', status: 'todo', priority: 'medium', board: bid, assignee: null, order: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ]);
  ls('comments', [
    { _id: uid(), text: 'Looks good, approved!', task: t1, user: me.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { _id: uid(), text: 'Working on this now', task: t2, user: me.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ]);
}
seedData();

function authCheck() {
  const u = JSON.parse(localStorage.getItem('currentUser') || 'null');
  if (!u) throw new Error('No token, authorization denied');
  return u;
}

function findUser(id) { return (ls('users') || []).find(u => u.id === id) || null; }
function toUserObj(u) { return u ? { _id: u.id, name: u.name, email: u.email } : null; }

async function api(method, path, body) {
  const parts = path.split('/').filter(Boolean);
  const route = parts[0];

  if (route === 'auth') {
    if (path === '/auth/register' && method === 'POST') {
      const users = ls('users');
      if (users.find(u => u.email === body.email)) throw new Error('User already exists');
      const user = { id: uid(), name: body.name, email: body.email, password: body.password };
      ls('users', [...users, user]);
      const tk = uid() + uid();
      const uo = { id: user.id, name: user.name, email: user.email, token: tk };
      localStorage.setItem('currentUser', JSON.stringify(uo));
      setToken(tk);
      return { token: tk, user: { id: user.id, name: user.name, email: user.email } };
    }
    if (path === '/auth/login' && method === 'POST') {
      const users = ls('users');
      const user = users.find(u => u.email === body.email && u.password === body.password);
      if (!user) throw new Error('Invalid credentials');
      const tk = uid() + uid();
      const uo = { id: user.id, name: user.name, email: user.email, token: tk };
      localStorage.setItem('currentUser', JSON.stringify(uo));
      setToken(tk);
      return { token: tk, user: { id: user.id, name: user.name, email: user.email } };
    }
    if (path === '/auth/me' && method === 'GET') {
      const u = authCheck();
      return { _id: u.id, name: u.name, email: u.email };
    }
  }

  const u = authCheck();

  if (route === 'projects') {
    const all = ls('projects');
    if (method === 'GET' && parts.length === 1) {
      return all.filter(p => p.owner === u.id || p.members.includes(u.id));
    }
    if (method === 'POST' && parts.length === 1) {
      const p = { _id: uid(), name: body.name, description: body.description || '', owner: u.id, members: [u.id], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      ls('projects', [...all, p]);
      return p;
    }
    if (method === 'GET' && parts.length === 2) {
      const p = all.find(x => x._id === parts[1]);
      if (!p) throw new Error('Project not found');
      return { ...p, members: (p.members || []).map(id => findUser(id)).filter(Boolean).map(toUserObj) };
    }
    if (method === 'DELETE' && parts.length === 2) {
      const boards = ls('boards');
      boards.filter(b => b.project === parts[1]).forEach(b => {
        const tasks = ls('tasks');
        ls('tasks', tasks.filter(t => t.board !== b._id));
      });
      ls('boards', boards.filter(b => b.project !== parts[1]));
      ls('projects', all.filter(x => x._id !== parts[1]));
      return { msg: 'Project deleted' };
    }
  }

  if (route === 'boards') {
    const all = ls('boards');
    if (method === 'GET' && parts[1] === 'project' && parts.length === 3) {
      return all.filter(b => b.project === parts[2]);
    }
    if (method === 'POST' && parts.length === 1) {
      const b = { _id: uid(), name: body.name, project: body.project, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      ls('boards', [...all, b]);
      return b;
    }
    if (method === 'DELETE' && parts.length === 2) {
      const tasks = ls('tasks');
      ls('tasks', tasks.filter(t => t.board !== parts[1]));
      ls('boards', all.filter(b => b._id !== parts[1]));
      return { msg: 'Board deleted' };
    }
  }

  if (route === 'tasks') {
    const all = ls('tasks');
    if (method === 'GET' && parts[1] === 'board' && parts.length === 3) {
      return all.filter(t => t.board === parts[2])
        .map(t => ({ ...t, assignee: t.assignee ? toUserObj(findUser(t.assignee)) : null }))
        .sort((a, b) => a.order - b.order);
    }
    if (method === 'POST' && parts.length === 1) {
      const count = all.filter(t => t.board === body.board).length;
      const t = { _id: uid(), title: body.title, description: body.description || '', status: body.status || 'todo', priority: body.priority || 'medium', board: body.board, assignee: body.assignee || null, order: count, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      ls('tasks', [...all, t]);
      return { ...t, assignee: t.assignee ? toUserObj(findUser(t.assignee)) : null };
    }
    if (method === 'PUT' && parts.length === 2 && path.includes('/status')) {
      const { status, order } = body;
      const list = all.map(t => t._id === parts[1] ? { ...t, status, order, updatedAt: new Date().toISOString() } : t);
      ls('tasks', list);
      const task = list.find(t => t._id === parts[1]);
      return { ...task, assignee: task.assignee ? toUserObj(findUser(task.assignee)) : null };
    }
    if (method === 'PUT' && parts.length === 2) {
      const list = all.map(t => t._id === parts[1] ? { ...t, ...body, updatedAt: new Date().toISOString() } : t);
      ls('tasks', list);
      const task = list.find(t => t._id === parts[1]);
      return { ...task, assignee: task.assignee ? toUserObj(findUser(task.assignee)) : null };
    }
    if (method === 'DELETE' && parts.length === 2) {
      ls('tasks', all.filter(t => t._id !== parts[1]));
      return { msg: 'Task deleted' };
    }
  }

  if (route === 'comments') {
    const all = ls('comments');
    if (method === 'GET' && parts[1] === 'task' && parts.length === 3) {
      return all.filter(c => c.task === parts[2])
        .map(c => ({ ...c, user: toUserObj(findUser(c.user)) }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    if (method === 'POST' && parts.length === 1) {
      const c = { _id: uid(), text: body.text, task: body.task, user: u.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      ls('comments', [...all, c]);
      return { ...c, user: toUserObj(findUser(u.id)) };
    }
  }

  throw new Error('Route not found: ' + method + ' ' + path);
}
