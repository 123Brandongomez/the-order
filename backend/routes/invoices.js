import express from 'express';
import { dbAll, dbGet, dbRun } from '../config/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Get all invoices
router.get('/', authenticateToken, authorizeRoles('cajero', 'administrador'), async (req, res) => {
  try {
    const invoices = await dbAll(`
      SELECT i.*, u.name as customer_name, u.email as customer_email
      FROM invoices i
      LEFT JOIN users u ON i.customer_id = u.id
      ORDER BY i.created_at DESC
    `);
    res.json(invoices);
  } catch (error) {
    console.error('Get invoices error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Get invoice by id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const invoice = await dbGet(`
      SELECT i.*, u.name as customer_name, u.email as customer_email, u.phone, u.address
      FROM invoices i
      LEFT JOIN users u ON i.customer_id = u.id
      WHERE i.id = ?
    `, [id]);

    if (!invoice) {
      return res.status(404).json({ error: 'Factura no encontrada' });
    }

    // Check permissions
    if (req.user.role === 'cliente' && invoice.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado' });
    }

    // Get order details
    const orderItems = await dbAll(`
      SELECT oi.*, p.name as product_name
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `, [invoice.order_id]);

    invoice.items = orderItems;
    res.json(invoice);
  } catch (error) {
    console.error('Get invoice error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Create invoice from order
router.post('/from-order/:orderId', authenticateToken, authorizeRoles('cajero', 'administrador'), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { payment_method = 'efectivo', tax_rate = 0.16 } = req.body;

    // Get order
    const order = await dbGet('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    // Check if invoice already exists
    const existingInvoice = await dbGet('SELECT id FROM invoices WHERE order_id = ?', [orderId]);
    if (existingInvoice) {
      return res.status(400).json({ error: 'Ya existe una factura para este pedido' });
    }

    const subtotal = parseFloat(order.total);
    const tax = subtotal * tax_rate;
    const total = subtotal + tax;

    // Create invoice
    const result = await dbRun(`
      INSERT INTO invoices (order_id, customer_id, subtotal, tax, total, payment_method)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [orderId, order.customer_id, subtotal, tax, total, payment_method]);

    const newInvoice = await dbGet(`
      SELECT i.*, u.name as customer_name, u.email as customer_email
      FROM invoices i
      LEFT JOIN users u ON i.customer_id = u.id
      WHERE i.id = ?
    `, [result.lastID]);

    res.status(201).json({ message: 'Factura creada', invoice: newInvoice });
  } catch (error) {
    console.error('Create invoice error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Mark invoice as paid
router.patch('/:id/pay', authenticateToken, authorizeRoles('cajero', 'administrador'), async (req, res) => {
  try {
    const { id } = req.params;

    await dbRun(`
      UPDATE invoices 
      SET paid = 1
      WHERE id = ?
    `, [id]);

    const updatedInvoice = await dbGet('SELECT * FROM invoices WHERE id = ?', [id]);
    res.json({ message: 'Factura marcada como pagada', invoice: updatedInvoice });
  } catch (error) {
    console.error('Pay invoice error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;