const router = require('express').Router();
const Comment = require('../models/Comment');
const auth = require('../middleware/auth');

router.get('/task/:taskId', auth, async (req, res) => {
  try {
    const comments = await Comment.find({ task: req.params.taskId }).populate('user', 'name email').sort({ createdAt: -1 });
    res.json(comments);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { text, task } = req.body;
    const comment = new Comment({ text, task, user: req.user.id });
    await comment.save();
    const populated = await Comment.findById(comment.id).populate('user', 'name email');
    res.json(populated);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Comment.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
