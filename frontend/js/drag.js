function allowDrop(e) { e.preventDefault(); }

function dragstart(e) {
  e.dataTransfer.setData('text/plain', e.target.id);
  setTimeout(() => e.target.classList.add('dragging'), 0);
}

function dragend(e) {
  e.target.classList.remove('dragging');
}

async function drop(e) {
  e.preventDefault();
  const taskId = e.dataTransfer.getData('text/plain');
  const targetList = e.target.closest('.task-list');
  if (!targetList) return;
  const newStatus = targetList.parentElement.dataset.status;
  const items = targetList.querySelectorAll('.task-card');
  const order = items.length;
  try {
    const task = await api('PUT', `/tasks/${taskId}/status`, { status: newStatus, order });
    loadTasks(currentBoardId);
  } catch (err) {
    console.error(err);
  }
}
