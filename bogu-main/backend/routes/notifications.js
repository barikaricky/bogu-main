import express from 'express';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/notifications — fetch notifications for the current user's role
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 30, unreadOnly } = req.query;
    const query = { forRoles: req.user.role };
    if (unreadOnly === 'true') {
      query.readBy = { $ne: req.user._id };
    }

    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({
      forRoles: req.user.role,
      readBy: { $ne: req.user._id }
    });

    const notifications = await Notification.find(query)
      .populate('createdBy', 'firstName lastName role')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    // Add isRead flag per notification for current user
    const items = notifications.map(n => ({
      ...n.toObject(),
      isRead: n.readBy.some(id => id.toString() === req.user._id.toString())
    }));

    res.json({ success: true, data: items, unreadCount, pagination: { total, page: parseInt(page) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/notifications/:id/read — mark one notification as read
router.put('/:id/read', protect, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { readBy: req.user._id } },
      { new: true }
    );
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    res.json({ success: true, data: notification });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/notifications/read-all — mark all as read for current user's role
router.put('/read-all', protect, async (req, res) => {
  try {
    await Notification.updateMany(
      { forRoles: req.user.role, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
