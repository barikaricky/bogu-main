import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiBell, FiX, FiCheckCircle, FiActivity, FiMonitor } from 'react-icons/fi';
import { notificationAPI } from '../../services/api';
import { playNotificationSound } from '../../utils/notificationSound';
import './NotificationBell.css';

const POLL_INTERVAL = 30000; // 30 seconds

const NotificationBell = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);
  const intervalRef = useRef(null);
  const prevUnreadCountRef = useRef(0); // Track previous unread count

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await notificationAPI.getAll({ limit: 20 });
      const newNotifications = res.data.data || [];
      const newUnreadCount = res.data.unreadCount || 0;
      
      // Play sound if unread count increased (new notification arrived)
      if (prevUnreadCountRef.current !== null && newUnreadCount > prevUnreadCountRef.current) {
        playNotificationSound();
      }
      
      prevUnreadCountRef.current = newUnreadCount;
      setNotifications(newNotifications);
      setUnreadCount(newUnreadCount);
    } catch {
      // Silently fail — don't disrupt the app if notifications API is unavailable
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    intervalRef.current = setInterval(fetchNotifications, POLL_INTERVAL);
    return () => clearInterval(intervalRef.current);
  }, [fetchNotifications]);

  // Close panel when clicking outside
  useEffect(() => {
    const handleClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const handleOpen = () => {
    setOpen(prev => !prev);
    if (!open) fetchNotifications();
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationAPI.markRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* ignore */ }
  };

  const handleMarkAll = async () => {
    try {
      setLoading(true);
      await notificationAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const getIcon = (type) => {
    if (type === 'new_lab_test' || type === 'lab_result_ready') return <FiActivity />;
    if (type === 'new_scan' || type === 'scan_result_ready') return <FiMonitor />;
    return <FiBell />;
  };

  const getTypeColor = (type) => {
    if (type === 'lab_result_ready' || type === 'scan_result_ready') return 'notif-ready';
    return 'notif-new';
  };

  const handleNotifClick = async (n) => {
    if (!n.isRead) await handleMarkRead(n._id);
    setOpen(false);
    if (n.type === 'new_lab_test' || n.type === 'lab_result_ready') {
      navigate('/dashboard/lab-tests');
    } else if (n.type === 'new_scan' || n.type === 'scan_result_ready') {
      navigate('/dashboard/scans');
    }
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className="notif-bell-wrapper" ref={panelRef}>
      <button className={`notif-bell-btn ${unreadCount > 0 ? 'has-unread' : ''}`} onClick={handleOpen} title="Notifications">
        <FiBell size={18} />
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-panel-header">
            <span className="notif-panel-title">
              <FiBell size={15} /> Notifications
              {unreadCount > 0 && <span className="notif-unread-label">{unreadCount} new</span>}
            </span>
            <div className="notif-panel-actions">
              {unreadCount > 0 && (
                <button className="notif-mark-all" onClick={handleMarkAll} disabled={loading}>
                  <FiCheckCircle size={13} /> Mark all read
                </button>
              )}
              <button className="notif-close-btn" onClick={() => setOpen(false)}><FiX size={16} /></button>
            </div>
          </div>

          <div className="notif-list">
            {notifications.length === 0 ? (
              <div className="notif-empty">
                <FiBell size={32} />
                <p>No notifications yet</p>
              </div>
            ) : notifications.map(n => (
              <div
                key={n._id}
                className={`notif-item ${!n.isRead ? 'unread' : ''} ${getTypeColor(n.type)}`}
                onClick={() => handleNotifClick(n)}
              >
                <div className="notif-item-icon">{getIcon(n.type)}</div>
                <div className="notif-item-body">
                  <p className="notif-item-title">{n.title}</p>
                  <p className="notif-item-msg">{n.message}</p>
                  <span className="notif-item-time">{timeAgo(n.createdAt)}</span>
                </div>
                {!n.isRead && <div className="notif-dot" />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
