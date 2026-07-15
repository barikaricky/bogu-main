import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create uploads directories if they don't exist
const uploadsDir = path.join(__dirname, '../uploads');
const labResultsDir = path.join(uploadsDir, 'lab-results');
const scanImagesDir = path.join(uploadsDir, 'scan-images');

[uploadsDir, labResultsDir, scanImagesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure storage for lab results
const labResultsStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, labResultsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `lab-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

// Configure storage for scan images
const scanImagesStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, scanImagesDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `scan-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

// File filter for PDFs only
const fileFilter = (req, file, cb) => {
  const allowedTypes = /pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = file.mimetype === 'application/pdf';

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF files (.pdf) are allowed'));
  }
};

// Multer upload configurations
export const uploadLabResults = multer({
  storage: labResultsStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
}).array('attachments', 5); // Allow up to 5 files

export const uploadScanImages = multer({
  storage: scanImagesStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
}).array('scanImages', 10); // Allow up to 10 images
