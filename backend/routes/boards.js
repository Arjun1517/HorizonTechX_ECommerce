const router = require('express').Router();
const Board = require('../models/Board');
const Task = require('../models/Task');
const auth = require('../middleware/auth');

router.get('/project/:projectId', auth, async (req, res) => {
  try {
    const boards = await Board.find({ project: req.params.projectId });
    res.json(boards);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { name, project } = req.body;
    const board = new Board({ name, project });
    await board.save();
    res.json(board);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const board = await Board.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(board);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Task.deleteMany({ board: req.params.id });
    await Board.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Board deleted' });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
