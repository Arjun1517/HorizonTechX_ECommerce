const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/boards', require('./routes/boards'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/comments', require('./routes/comments'));

io.on('connection', (socket) => {
  console.log('a user connected', socket.id);
  socket.on('join-board', (boardId) => {
    socket.join(boardId);
  });
  socket.on('task-updated', (data) => {
    socket.to(data.boardId).emit('task-updated', data);
  });
  socket.on('task-created', (data) => {
    socket.to(data.boardId).emit('task-created', data);
  });
  socket.on('task-deleted', (data) => {
    socket.to(data.boardId).emit('task-deleted', data);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
