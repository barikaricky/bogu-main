import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import bodyParser from 'body-parser';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Route imports
import authRoutes from './routes/auth.js';
import patientRoutes from './routes/patients.js';
import labTestRoutes from './routes/labTests.js';
import scanRoutes from './routes/scans.js';
import reportRoutes from './routes/reports.js';
import feedbackRoutes from './routes/feedback.js';
import dashboardRoutes from './routes/dashboard.js';
import financialRoutes from './routes/financials.js';
import notificationRoutes from './routes/notifications.js';
import paymentRoutes from './routes/payments.js';
import invoiceRoutes from './routes/invoices.js';
import expenseRoutes from './routes/expenses.js';
import webauthnRoutes from './routes/webauthn.js';
import inventoryRoutes from './routes/inventory.js';
import auditLogRoutes from './routes/auditLog.js';
import exportRoutes from './routes/export.js';
import qualityControlRoutes from './routes/qualityControl.js';
import equipmentRoutes from './routes/equipment.js';
import { startCronJobs } from './services/performanceCron.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'https://bogudiagnostics.com',
    'https://www.bogudiagnostics.com',
    'https://bogu.netlify.app',
    'https://boguadmin.netlify.app',
  ],
  credentials: true
}));
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded files (profile images etc.)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB Connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

connectDB().then(() => {
  startCronJobs();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'BOGU Diagnostics API is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/lab-tests', labTestRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/financials', financialRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/webauthn', webauthnRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/audit-log', auditLogRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/quality-control', qualityControlRoutes);
app.use('/api/equipment', equipmentRoutes);

// Legacy booking route
app.post('/api/bookings', async (req, res) => {
  try {
    const { name, phone, testType, date } = req.body;
    res.json({ 
      success: true, 
      message: 'Booking received successfully',
      data: { name, phone, testType, date }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Legacy contact route
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    res.json({ 
      success: true, 
      message: 'Contact form submitted successfully',
      data: { name, email, phone, message }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Server error', error: err.message });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`BOGU Diagnostics API running on port ${PORT}`);
});
