# Quick Start Guide - BOGU Diagnostics

## 🚀 Quick Setup (5 Minutes)

### Step 1: Install Dependencies

Open a terminal and run:

```bash
cd "c:\Users\Hp\Documents\programing project\BOGU"
```

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd ../frontend
npm install
```

### Step 2: Start the Application

**Option A: Run Backend and Frontend Separately**

Terminal 1 - Backend:
```bash
cd backend
npm run dev
```
✅ Backend running on: http://localhost:5000

Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```
✅ Frontend running on: http://localhost:5173

**Option B: Run Both Simultaneously (requires concurrently)**

From root directory:
```bash
npm install
npm run dev
```

### Step 3: Open in Browser

Navigate to: **http://localhost:5173**

---

## 📋 What You'll See

### ✨ Features Working Out of the Box:

1. **Navigation Bar**
   - Sticky header with smooth scroll
   - Responsive mobile menu
   - "Book a Test" and "Call Now" buttons

2. **Hero Carousel** (6 Slides with Animations)
   - Auto-rotating every 5 seconds
   - Manual navigation with arrows
   - Dot indicators
   - Smooth animations:
     - Ken Burns zoom effect
     - Slide-in transitions
     - Fade-up animations
     - Stagger reveal

3. **Services Section**
   - Complete list of laboratory tests
   - Contact information
   - Hover effects on cards

---

## 🔧 Testing the Backend API

### Health Check
```bash
curl http://localhost:5000/api/health
```

### Create Booking
```bash
curl -X POST http://localhost:5000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "phone": "1234567890",
    "testType": "Blood Test",
    "date": "2024-01-25"
  }'
```

### Contact Form
```bash
curl -X POST http://localhost:5000/api/contact \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "0987654321",
    "message": "I need more information"
  }'
```

---

## 📱 Responsive Testing

The application is fully responsive. Test on:
- Desktop: 1920px and above
- Laptop: 1366px
- Tablet: 768px
- Mobile: 375px

---

## 🎨 Customization Guide

### Change Primary Color

In all CSS files, replace `#00a087` with your color:

**Files to update:**
- `frontend/src/components/Navbar.css`
- `frontend/src/components/HeroCarousel.css`
- `frontend/src/components/Services.css`

### Add Your Own Images

Edit `frontend/src/components/HeroCarousel.css`:

```css
.slide-slide1 {
  background: url('./assets/images/lab-1.jpg');
  background-size: cover;
  background-position: center;
}
```

### Update Contact Information

Edit `frontend/src/components/Services.jsx`:
- Phone number: Line 67
- Address: Line 72

---

## 🐛 Troubleshooting

### Port Already in Use

**Frontend (5173):**
```bash
# Kill the process and restart
npm run dev -- --port 3000
```

**Backend (5000):**
Edit `backend/.env`:
```
PORT=3001
```

### MongoDB Connection Error

The app will work without MongoDB. To fix:

1. **Install MongoDB** (if local)
2. **Use MongoDB Atlas** (cloud):
   - Get connection string
   - Update `backend/.env`:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/BOGU-Diagnostics
   ```

### React Components Not Showing

Clear browser cache and restart:
```bash
cd frontend
rm -rf node_modules
npm install
npm run dev
```

---

## ✅ Verification Checklist

- [ ] Backend running on port 5000
- [ ] Frontend running on port 5173
- [ ] Navigation bar appears at top
- [ ] Hero carousel auto-plays
- [ ] Arrows navigate between slides
- [ ] Services section displays below carousel
- [ ] Mobile menu works on small screens
- [ ] All animations are smooth

---

## 📞 Support

If you encounter any issues:
1. Check terminal for error messages
2. Verify all dependencies are installed
3. Ensure ports 5000 and 5173 are available
4. Check browser console for errors (F12)

---

## 🎉 Next Steps

1. Add more sections (About Us, Ultrasound, Contact Form)
2. Implement booking form functionality
3. Add database models for bookings
4. Deploy to production (Vercel + Render/Railway)

**Enjoy building with BOGU Diagnostics! 🏥**
