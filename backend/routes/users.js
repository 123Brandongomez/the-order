import express from 'express';
import { dbAll, dbGet, dbRun } from '../config/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Get all users (admin only)
router.get('/', authenticateToken, authorizeRoles('administrador'), async (req, res) => {
  try {
    const users = await dbAll('SELECT id, name, email, role, phone, address, created_at FROM users');
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Get user by id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user can access this data
    if (req.user.role !== 'administrador' && req.user.id !== parseInt(id)) {
      return res.status(403).json({ error: 'No autorizado' });
    }

    const user = await dbGet('SELECT id, name, email, role, phone, address, created_at FROM users WHERE id = ?', [id]);
    
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Update user
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, role } = req.body;

    // Check permissions
    if (req.user.role !== 'administrador' && req.user.id !== parseInt(id)) {
      return res.status(403).json({ error: 'No autorizado' });
    }

    // Only admin can change roles
    if (role && req.user.role !== 'administrador') {
      return res.status(403).json({ error: 'Solo el administrador puede cambiar roles' });
    }

    const updateFields = [];
    const values = [];

    if (name) { updateFields.push('name = ?'); values.push(name); }
    if (email) { updateFields.push('email = ?'); values.push(email); }
    if (phone) { updateFields.push('phone = ?'); values.push(phone); }
    if (address) { updateFields.push('address = ?'); values.push(address); }
    if (role && req.user.role === 'administrador') { 
      updateFields.push('role = ?'); 
      values.push(role); 
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    await dbRun(`
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `, values);

    const updatedUser = await dbGet('SELECT id, name, email, role, phone, address FROM users WHERE id = ?', [id]);
    res.json({ message: 'Usuario actualizado', user: updatedUser });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;