let currentBoardId = null;
let currentProjectId = null;
let users = {};

function showView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const el = document.getElementById(`view-${view}`);
  if (el) el.classList.add('active');
  updateNav();
}

function closeModal() {
  document.getElementById('modal').style.display = 'none';
}

function showModal(html) {
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal').style.display = 'flex';
}

async function loadProjects() {
  try {
    const projects = await api('GET', '/projects');
    const list = document.getElementById('project-list');
    list.innerHTML = projects.map(p => `
      <div class="project-card" onclick="selectProject('${p._id}')">
        <div>
          <strong>${p.name}</strong>
          <p style="font-size:0.85rem;color:#7f8c8d">${p.description || ''}</p>
        </div>
        <button class="delete-btn" onclick="event.stopPropagation();deleteProject('${p._id}')">Delete</button>
      </div>
    `).join('');
    showView('projects');
  } catch (e) {
    alert('Failed to load projects: ' + e.message);
  }
}

async function selectProject(id) {
  try {
    currentProjectId = id;
    const project = await api('GET', `/projects/${id}`);
    let boards = await api('GET', `/boards/project/${id}`);
    if (boards.length === 0) {
      await api('POST', '/boards', { name: 'Sprint Board', project: id });
      boards = await api('GET', `/boards/project/${id}`);
    }
    const board = boards[0];
    currentBoardId = board._id;
    document.getElementById('board-title').textContent = `${project.name} / ${board.name}`;
    loadTasks(board._id);
    showView('board');
  } catch (e) {
    alert('Failed to open project: ' + e.message);
  }
}

async function loadTasks(boardId) {
  try {
    const tasks = await api('GET', `/tasks/board/${boardId}`);
    const cols = { todo: [], 'in-progress': [], done: [] };
    tasks.forEach(t => { cols[t.status]?.push(t); if (t.assignee) users[t.assignee._id] = t.assignee; });
    ['todo', 'in-progress', 'done'].forEach(status => {
      const list = document.getElementById(`${status}-list`);
      if (!list) return;
      list.innerHTML = cols[status].map(t => `
        <div class="task-card" id="${t._id}" draggable="true"
             ondragstart="dragstart(event)" ondragend="dragend(event)"
             onclick="showTaskDetail('${t._id}')">
          <h4>${t.title}</h4>
          ${t.assignee ? `<div class="assignee">👤 ${t.assignee.name}</div>` : ''}
          <span class="priority priority-${t.priority}">${t.priority}</span>
        </div>
      `).join('');
      const count = document.getElementById(`count-${status}`);
      if (count) count.textContent = cols[status].length;
    });
  } catch (e) {
    console.error('Failed to load tasks:', e);
  }
}

async function deleteProject(id) {
  if (!confirm('Delete this project?')) return;
  try {
    await api('DELETE', `/projects/${id}`);
    loadProjects();
  } catch (e) {
    alert('Failed to delete project: ' + e.message);
  }
}

function showCreateProject() {
  showModal(`
    <h3>New Project</h3>
    <input type="text" id="new-project-name" placeholder="Project name" />
    <input type="text" id="new-project-desc" placeholder="Description (optional)" />
    <button onclick="createProject()">Create</button>
  `);
}

async function createProject() {
  try {
    const name = document.getElementById('new-project-name').value;
    const description = document.getElementById('new-project-desc').value;
    await api('POST', '/projects', { name, description });
    closeModal();
    loadProjects();
  } catch (e) {
    alert('Failed to create project: ' + e.message);
  }
}

function showCreateTask(status) {
  showModal(`
    <h3>New Task</h3>
    <input type="text" id="new-task-title" placeholder="Task title" />
    <textarea id="new-task-desc" placeholder="Description"></textarea>
    <select id="new-task-priority">
      <option value="low">Low</option>
      <option value="medium" selected>Medium</option>
      <option value="high">High</option>
    </select>
    <button onclick="createTask('${status}')">Create</button>
  `);
}

async function createTask(status) {
  try {
    const title = document.getElementById('new-task-title').value;
    const description = document.getElementById('new-task-desc').value;
    const priority = document.getElementById('new-task-priority').value;
    const task = await api('POST', '/tasks', { title, description, board: currentBoardId, priority, status });
    closeModal();
    loadTasks(currentBoardId);
    
  } catch (e) {
    alert('Failed to create task: ' + e.message);
  }
}

async function showTaskDetail(taskId) {
  try {
    const tasks = await api('GET', `/tasks/board/${currentBoardId}`);
    const task = tasks.find(t => t._id === taskId);
    if (!task) return;
    const comments = await api('GET', `/comments/task/${taskId}`);
    const allUsers = await api('GET', `/projects/${currentProjectId}`).then(p => p.members || []);
    const statusLabels = { 'todo': 'To Do', 'in-progress': 'In Progress', 'done': 'Done' };
    showModal(`
      <h3>${escapeHtml(task.title)}</h3>
      <p>${escapeHtml(task.description || '')}</p>
      <p><strong>Priority:</strong> ${task.priority} | <strong>Status:</strong> ${statusLabels[task.status] || task.status}</p>
      <div style="margin:0.75rem 0">
        <label><strong>Assignee:</strong></label>
        <select id="assignee-select" onchange="assignTask('${taskId}')">
          <option value="">Unassigned</option>
          ${allUsers.map(u => `<option value="${u._id}" ${task.assignee?._id === u._id ? 'selected' : ''}>${escapeHtml(u.name)}</option>`).join('')}
        </select>
      </div>
      <button onclick="showTaskEdit('${taskId}')" style="background:#f39c12;margin-right:0.5rem">Edit</button>
      <button onclick="deleteTaskItem('${taskId}')" style="background:#e74c3c">Delete</button>
      <hr style="margin-top:1rem"/>
      <h4>Comments</h4>
      <div id="comment-list">
        ${comments.map(c => `<div class="comment"><span class="user">${escapeHtml(c.user.name)}:</span> ${escapeHtml(c.text)}</div>`).join('')}
      </div>
      <div style="margin-top:0.75rem;display:flex;gap:0.5rem">
        <input type="text" id="comment-text" placeholder="Add comment..." style="flex:1" />
        <button onclick="addComment('${taskId}')">Send</button>
      </div>
    `);
  } catch (e) {
    alert('Failed to load task details: ' + e.message);
  }
}

async function showTaskEdit(taskId) {
  try {
    const tasks = await api('GET', `/tasks/board/${currentBoardId}`);
    const task = tasks.find(t => t._id === taskId);
    if (!task) return;
    showModal(`
      <h3>Edit Task</h3>
      <input type="text" id="edit-task-title" value="${escapeHtml(task.title)}" placeholder="Task title" />
      <textarea id="edit-task-desc" placeholder="Description">${escapeHtml(task.description || '')}</textarea>
      <select id="edit-task-priority">
        <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
        <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Medium</option>
        <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
      </select>
      <button onclick="saveTaskEdit('${taskId}')">Save</button>
      <button onclick="showTaskDetail('${taskId}')" style="background:#95a5a6">Cancel</button>
    `);
  } catch (e) {
    alert('Failed to load edit form: ' + e.message);
  }
}

function escapeHtml(text) {
  const d = document.createElement('div');
  d.textContent = text;
  return d.innerHTML;
}

async function saveTaskEdit(taskId) {
  try {
    const title = document.getElementById('edit-task-title').value;
    const description = document.getElementById('edit-task-desc').value;
    const priority = document.getElementById('edit-task-priority').value;
    await api('PUT', `/tasks/${taskId}`, { title, description, priority });
    loadTasks(currentBoardId);
    showTaskDetail(taskId);
  } catch (e) {
    alert('Failed to save task: ' + e.message);
  }
}

async function assignTask(taskId) {
  try {
    const assignee = document.getElementById('assignee-select').value || null;
    await api('PUT', `/tasks/${taskId}`, { assignee });
    loadTasks(currentBoardId);
  } catch (e) {
    console.error('Failed to assign:', e);
  }
}

async function addComment(taskId) {
  try {
    const text = document.getElementById('comment-text').value;
    if (!text) return;
    await api('POST', '/comments', { text, task: taskId });
    document.getElementById('comment-text').value = '';
    showTaskDetail(taskId);
  } catch (e) {
    alert('Failed to add comment: ' + e.message);
  }
}

async function deleteTaskItem(taskId) {
  if (!confirm('Delete this task?')) return;
  try {
    await api('DELETE', `/tasks/${taskId}`);
    closeModal();
    loadTasks(currentBoardId);
  } catch (e) {
    alert('Failed to delete task: ' + e.message);
  }
}

if (getToken()) { showView('projects'); loadProjects(); }
