import express from 'express';
import { body, validationResult } from 'express-validator';
import { dbAll, dbGet, dbRun } from '../config/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Get all categories
router.get('/', async (req, res) => {
  try {
    const categories = await dbAll('SELECT * FROM categories ORDER BY name');
    res.json(categories);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Create category
router.post('/', authenticateToken, authorizeRoles('administrador'), [
  body('name').notEmpty().withMessage('El nombre es requerido'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description } = req.body;

    const result = await dbRun(`
      INSERT INTO categories (name, description)
      VALUES (?, ?)
    `, [name, description]);

    const newCategory = await dbGet('SELECT * FROM categories WHERE id = ?', [result.lastID]);
    res.status(201).json({ message: 'Categoría creada', category: newCategory });
  } catch (error) {
    console.error('Create category error:', error);
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'La categoría ya existe' });
    }
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Update category
router.put('/:id', authenticateToken, authorizeRoles('administrador'), [
  body('name').notEmpty().withMessage('El nombre es requerido'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { name, description } = req.body;

    await dbRun(`
      UPDATE categories 
      SET name = ?, description = ?
      WHERE id = ?
    `, [name, description, id]);

    const updatedCategory = await dbGet('SELECT * FROM categories WHERE id = ?', [id]);
    res.json({ message: 'Categoría actualizada', category: updatedCategory });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Delete category
router.delete('/:id', authenticateToken, authorizeRoles('administrador'), async (req, res) => {
  try {
    const { id } = req.params;

    // Check if category has products
    const hasProducts = await dbGet('SELECT id FROM products WHERE category_id = ? LIMIT 1', [id]);
    if (hasProducts) {
      return res.status(400).json({ error: 'No se puede eliminar una categoría que tiene productos' });
    }

    await dbRun('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ message: 'Categoría eliminada' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;