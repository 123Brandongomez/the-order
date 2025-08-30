import express from 'express';
import multer from 'multer';
import { body, validationResult } from 'express-validator';
import { dbAll, dbGet, dbRun } from '../config/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = join(__dirname, '../uploads');
    if (!existsSync(uploadsDir)) {
      mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

const router = express.Router();

// Get all products
router.get('/', async (req, res) => {
  try {
    const products = await dbAll(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.name
    `);
    res.json(products);
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Get products by category
router.get('/category/:categoryId', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const products = await dbAll(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.category_id = ?
      ORDER BY p.name
    `, [categoryId]);
    res.json(products);
  } catch (error) {
    console.error('Get products by category error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Get product by id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const product = await dbGet(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `, [id]);
    
    if (!product) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json(product);
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Create product
router.post('/', authenticateToken, authorizeRoles('administrador'), upload.single('image'), [
  body('name').notEmpty().withMessage('El nombre es requerido'),
  body('price').isNumeric().withMessage('El precio debe ser un número'),
  body('category_id').isInt().withMessage('La categoría es requerida')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, price, category_id, available = true } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await dbRun(`
      INSERT INTO products (name, description, price, category_id, image_url, available)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [name, description, price, category_id, image_url, available]);

    const newProduct = await dbGet(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `, [result.lastID]);

    res.status(201).json({ message: 'Producto creado', product: newProduct });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Update product
router.put('/:id', authenticateToken, authorizeRoles('administrador'), upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, category_id, available } = req.body;

    // Get current product data
    const currentProduct = await dbGet('SELECT * FROM products WHERE id = ?', [id]);
    if (!currentProduct) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    // Prepare update fields and values
    const updateFields = [];
    const values = [];

    // Add fields to update if they are provided in the request
    if (name !== undefined) { 
      updateFields.push('name = ?'); 
      values.push(name); 
    }
    
    if (description !== undefined) { 
      updateFields.push('description = ?'); 
      values.push(description); 
    }
    
    if (price !== undefined) { 
      updateFields.push('price = ?'); 
      values.push(parseFloat(price)); 
    }
    
    if (category_id !== undefined) { 
      updateFields.push('category_id = ?'); 
      values.push(parseInt(category_id, 10)); 
    }
    
    if (available !== undefined) { 
      updateFields.push('available = ?'); 
      values.push(available === 'true' || available === true); 
    }
    
    // Handle file upload if present
    if (req.file) { 
      updateFields.push('image_url = ?'); 
      values.push(`/uploads/${req.file.filename}`); 
    }

    // If no fields to update, return error
    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No se proporcionaron campos para actualizar' });
    }

    // Add updated_at timestamp
    updateFields.push('updated_at = CURRENT_TIMESTAMP');

    // Build and execute the update query
    const query = `
      UPDATE products 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `;
    
    // Add the WHERE condition value
    values.push(parseInt(id, 10));
    
    await dbRun(query, values);

    // Fetch the updated product with category name
    const updatedProduct = await dbGet(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `, [id]);

    res.json({ message: 'Producto actualizado correctamente', product: updatedProduct });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Delete product
router.delete('/:id', authenticateToken, authorizeRoles('administrador'), async (req, res) => {
  try {
    const { id } = req.params;

    // Check if product is in any orders
    const hasOrders = await dbGet('SELECT id FROM order_items WHERE product_id = ? LIMIT 1', [id]);
    if (hasOrders) {
      return res.status(400).json({ error: 'No se puede eliminar un producto que está en pedidos' });
    }

    await dbRun('DELETE FROM products WHERE id = ?', [id]);
    res.json({ message: 'Producto eliminado' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;