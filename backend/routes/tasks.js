const router = require('express').Router();
const Task = require('../models/Task');
const auth = require('../middleware/auth');

router.get('/board/:boardId', auth, async (req, res) => {
  try {
    const tasks = await Task.find({ board: req.params.boardId }).populate('assignee', 'name email').sort({ order: 1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { title, description, board, assignee, priority, status } = req.body;
    const count = await Task.countDocuments({ board });
    const task = new Task({ title, description, board, assignee, priority, status, order: count });
    await task.save();
    const populated = await Task.findById(task.id).populate('assignee', 'name email');
    res.json(populated);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate('assignee', 'name email');
    res.json(task);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status, order } = req.body;
    const task = await Task.findByIdAndUpdate(req.params.id, { status, order }, { new: true }).populate('assignee', 'name email');
    res.json(task);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
