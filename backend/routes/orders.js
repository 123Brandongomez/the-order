import express from 'express';
import { body, validationResult } from 'express-validator';
import { dbAll, dbGet, dbRun } from '../config/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Get all orders
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = `
      SELECT o.*, u.name as customer_name, u.email as customer_email
      FROM orders o
      LEFT JOIN users u ON o.customer_id = u.id
    `;
    let params = [];

    // Filter by role
    if (req.user.role === 'cliente') {
      query += ' WHERE o.customer_id = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY o.created_at DESC';

    const orders = await dbAll(query, params);

    // Get order items for each order
    for (let order of orders) {
      const items = await dbAll(`
        SELECT oi.*, p.name as product_name, p.image_url
        FROM order_items oi
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [order.id]);
      order.items = items;
    }

    res.json(orders);
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Get order by id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const order = await dbGet(`
      SELECT o.*, u.name as customer_name, u.email as customer_email, u.phone, u.address
      FROM orders o
      LEFT JOIN users u ON o.customer_id = u.id
      WHERE o.id = ?
    `, [id]);

    if (!order) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    // Check permissions
    if (req.user.role === 'cliente' && order.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado' });
    }

    // Get order items
    const items = await dbAll(`
      SELECT oi.*, p.name as product_name, p.image_url
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `, [id]);

    order.items = items;
    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Create order
router.post('/', authenticateToken, [
  // We still validate that 'items' is a non-empty array at a high level.
  body('items').isArray({ min: 1 }).withMessage('Debe incluir al menos un producto')
], async (req, res) => {
  try {
    // Check for high-level validation errors (like 'items' not being an array)
    const highLevelErrors = validationResult(req);
    if (!highLevelErrors.isEmpty()) {
      return res.status(400).json({ errors: highLevelErrors.array() });
    }

    const { items, notes } = req.body;
    const customer_id = req.user.role === 'cliente' ? req.user.id : req.body.customer_id;

    if (!customer_id) {
      return res.status(400).json({ error: 'ID de cliente requerido' });
    }

    let total = 0;
    const orderItems = [];

    // Manually validate each item in the loop
    for (const item of items) {
      const product_id = parseInt(item.product_id, 10);
      if (isNaN(product_id) || product_id <= 0) {
        return res.status(400).json({ error: `El pedido contiene un ID de producto inválido: ${item.product_id}` });
      }

      const quantity = parseInt(item.quantity, 10);
      if (isNaN(quantity) || quantity <= 0) {
        return res.status(400).json({ error: `El pedido contiene una cantidad inválida: ${item.quantity}` });
      }

      const product = await dbGet('SELECT * FROM products WHERE id = ? AND available = 1', [product_id]);
      if (!product) {
        return res.status(400).json({ error: `Producto con ID ${product_id} no disponible o no existe.` });
      }

      const price = parseFloat(product.price);
      if (isNaN(price)) {
        return res.status(400).json({ error: `El producto "${product.name}" tiene un precio inválido. Por favor, corríjalo.` });
      }
      
      total += price * quantity;
      
      orderItems.push({
        product_id: product_id,
        quantity: quantity,
        price: price
      });
    }

    // --- Transaction-like block ---
    // Create order
    const orderResult = await dbRun(`
      INSERT INTO orders (customer_id, total, notes)
      VALUES (?, ?, ?)
    `, [customer_id, total, notes]);

    const newOrderId = orderResult.lastID;

    // Add order items
    for (const item of orderItems) {
      await dbRun(`
        INSERT INTO order_items (order_id, product_id, quantity, price)
        VALUES (?, ?, ?, ?)
      `, [newOrderId, item.product_id, item.quantity, item.price]);
    }
    // --- End of transaction-like block ---

    const newOrder = await dbGet(`
      SELECT o.*, u.name as customer_name
      FROM orders o
      LEFT JOIN users u ON o.customer_id = u.id
      WHERE o.id = ?
    `, [newOrderId]);

    res.status(201).json({ message: 'Pedido creado exitosamente', order: newOrder });

  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Error interno del servidor al crear el pedido.' });
  }
});

// Update order status
router.patch('/:id/status', authenticateToken, authorizeRoles('cocinero', 'cajero', 'administrador'), [
  body('status').isIn(['pendiente', 'preparando', 'listo', 'entregado', 'cancelado']).withMessage('Estado inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status } = req.body;

    await dbRun(`
      UPDATE orders 
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [status, id]);

    const updatedOrder = await dbGet('SELECT * FROM orders WHERE id = ?', [id]);
    res.json({ message: 'Estado del pedido actualizado', order: updatedOrder });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;