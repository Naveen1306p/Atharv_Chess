import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { Chess } from 'chess.js';

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

const rooms = new Map();

app.get('/health', (_req, res) => res.json({ ok: true, rooms: rooms.size }));

function publicRoom(room) {
  return {
    roomId: room.id,
    players: room.players,
    fen: room.chess.fen(),
    turn: room.chess.turn(),
    moves: room.moves,
    timeControlSeconds: room.timeControlSeconds,
    incrementSeconds: room.incrementSeconds,
    clocks: room.clocks,
    status: room.status,
    winner: room.winner,
    endReason: room.endReason,
    drawOfferBy: room.drawOfferBy,
  };
}

io.on('connection', (socket) => {
  socket.on('room:create', ({ name, avatar, timeControlSeconds = 600, incrementSeconds = 0 }, callback) => {
    const id = Math.random().toString(36).slice(2, 8).toUpperCase();
    const room = {
      id,
      chess: new Chess(),
      players: { w: { id: socket.id, name: name || 'White Player', avatar: avatar || '♔' } },
      moves: [],
      timeControlSeconds,
      incrementSeconds,
      clocks: { w: timeControlSeconds, b: timeControlSeconds },
      status: 'waiting',
      winner: null,
      endReason: null,
      drawOfferBy: null,
    };
    rooms.set(id, room);
    socket.join(id);
    callback?.({ ok: true, room: publicRoom(room), color: 'w' });
  });

  socket.on('room:join', ({ roomId, name, avatar }, callback) => {
    const room = rooms.get(String(roomId || '').toUpperCase());
    if (!room) return callback?.({ ok: false, error: 'Room not found.' });
    if (room.players.b) return callback?.({ ok: false, error: 'Room is full.' });
    room.players.b = { id: socket.id, name: name || 'Black Player', avatar: avatar || '♚' };
    room.status = 'playing';
    socket.join(room.id);
    callback?.({ ok: true, room: publicRoom(room), color: 'b' });
    io.to(room.id).emit('room:update', publicRoom(room));
  });

  socket.on('room:move', ({ roomId, from, to, promotion = 'q' }, callback) => {
    const room = rooms.get(String(roomId || '').toUpperCase());
    if (!room) return callback?.({ ok: false, error: 'Room not found.' });
    const color = room.chess.turn();
    const player = room.players[color];
    if (!player || player.id !== socket.id) return callback?.({ ok: false, error: 'Not your turn.' });

    let move;
    try {
      move = room.chess.move({ from, to, promotion });
    } catch {
      return callback?.({ ok: false, error: 'Illegal move.' });
    }
    if (!move) return callback?.({ ok: false, error: 'Illegal move.' });
    room.moves.push(move.san);
    room.drawOfferBy = null;
    room.clocks[color] += room.incrementSeconds;

    if (room.chess.isCheckmate()) {
      room.status = 'ended';
      room.winner = color;
      room.endReason = 'Checkmate';
    } else if (room.chess.isStalemate()) {
      room.status = 'ended';
      room.winner = 'draw';
      room.endReason = 'Stalemate';
    } else if (room.chess.isThreefoldRepetition()) {
      room.status = 'ended';
      room.winner = 'draw';
      room.endReason = 'Threefold repetition';
    } else if (room.chess.isInsufficientMaterial()) {
      room.status = 'ended';
      room.winner = 'draw';
      room.endReason = 'Insufficient material';
    } else if (room.chess.isDraw()) {
      room.status = 'ended';
      room.winner = 'draw';
      room.endReason = 'Draw rule';
    }

    io.to(room.id).emit('room:update', publicRoom(room));
    callback?.({ ok: true, room: publicRoom(room) });
  });

  socket.on('room:draw', ({ roomId }, callback) => {
    const room = rooms.get(String(roomId || '').toUpperCase());
    if (!room) return callback?.({ ok: false, error: 'Room not found.' });
    const color = room.chess.turn();
    const player = room.players[color];
    if (!player || player.id !== socket.id) return callback?.({ ok: false, error: 'You cannot offer a draw.' });
    room.drawOfferBy = color;
    io.to(room.id).emit('room:update', publicRoom(room));
    callback?.({ ok: true });
  });

  socket.on('room:resign', ({ roomId }, callback) => {
    const room = rooms.get(String(roomId || '').toUpperCase());
    if (!room) return callback?.({ ok: false, error: 'Room not found.' });
    const playerColor = room.players.w?.id === socket.id ? 'w' : room.players.b?.id === socket.id ? 'b' : null;
    if (!playerColor) return callback?.({ ok: false, error: 'Not a player.' });
    room.status = 'ended';
    room.winner = playerColor === 'w' ? 'b' : 'w';
    room.endReason = 'Resignation';
    io.to(room.id).emit('room:update', publicRoom(room));
    callback?.({ ok: true });
  });

  socket.on('disconnect', () => {});
});

const port = Number(process.env.PORT || 3001);
httpServer.listen(port, () => console.log(`Chess Legends multiplayer server listening on ${port}`));
