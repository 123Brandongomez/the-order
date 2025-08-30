import express from 'express';
import { dbGet, dbAll } from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// This route is protected and only accessible by administrators
router.get('/stats', authenticateToken, async (req, res) => {
  // Additional check to ensure only admin can access
  if (req.user.role !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de administrador.' });
  }

  try {
    const userCount = await dbGet('SELECT COUNT(*) as count FROM users');
    const productCount = await dbGet('SELECT COUNT(*) as count FROM products');
    const orderCount = await dbGet('SELECT COUNT(*) as count FROM orders');
    const invoiceCount = await dbGet('SELECT COUNT(*) as count FROM invoices');

    res.json({
      users: userCount.count,
      products: productCount.count,
      orders: orderCount.count,
      invoices: invoiceCount.count,
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;
