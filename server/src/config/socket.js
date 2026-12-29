const socketSetup = (io) => {
  io.on('connection', (socket) => {
    socket.on('join_admin_room', () => {
      socket.join('admin_room');
    });

    socket.on('join_order_room', (orderId) => {
      socket.join(`order_${orderId}`);
    });

    socket.on('join_pos_room', () => {
      socket.join('pos_room');
    });

    socket.on('disconnect', () => {});
  });
};

module.exports = socketSetup;
