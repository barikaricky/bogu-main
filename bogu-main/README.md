# BOGU Diagnostics - Medical Diagnostic Center

A full-stack MERN (MongoDB, Express, React, Node.js) application for BOGU Diagnostics Medical Diagnostic Center.

## Features

- **Responsive Navigation Bar** - Sticky navigation with smooth scroll
- **6-Slide Hero Carousel** - Animated carousel with:
  - Medical Diagnostics (Ken Burns zoom effect)
  - Ultrasound & Imaging (Slide-in from left + pulse button)
  - Women's Health & Fertility (Fade-up with parallax)
  - Laboratory Testing (Stagger reveal animation)
  - Diagnostics Services (Icon animation + button glow)
  - Patient-Centered Healthcare (Fade transition)
- **Trust & Credibility Strip** - Icon slide-in on scroll with bounce animation
- **About Snapshot** - Image fade-in and text slide-up animations
- **Core Services Cards** - 3 service cards with hover lift and image zoom
- **Laboratory Services** - Sequential test items appear animation
- **Ultrasound Services** - Horizontal scroll reveal with scanning line overlay
- **Services Section** - Complete diagnostic tests list with contact info
- **Footer** - Comprehensive footer with links and contact details

## Tech Stack

### Frontend
- React 18
- Vite
- CSS3 with animations (Ken Burns effect, fade-in, slide-in, stagger)

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- CORS enabled

## Project Structure

```
BOGU/
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env
│   ├── routes/
│   ├── models/
│   └── controllers/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx & Navbar.css
│   │   │   ├── HeroCarousel.jsx & HeroCarousel.css
│   │   │   ├── TrustStrip.jsx & TrustStrip.css
│   │   │   ├── AboutSnapshot.jsx & AboutSnapshot.css
│   │   │   ├── ServiceCards.jsx & ServiceCards.css
│   │   │   ├── LabServices.jsx & LabServices.css
│   │   │   ├── UltrasoundServices.jsx & UltrasoundServices.css
│   │   │   ├── Services.jsx & Services.css
│   │   │   └── Footer.jsx & Footer.css
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   cd "c:\Users\Hp\Documents\programing project\BOGU"
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

### Configuration

1. **Backend Environment Variables**
   
   Create a `.env` file in the `backend` folder (already created):
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/BOGU-Diagnostics
   NODE_ENV=development
   ```

### Running the Application

1. **Start MongoDB** (if using local)
   ```bash
   mongod
   ```

2. **Start Backend Server**
   ```bash
   cd backend
   npm run dev
   ```
   Backend will run on: http://localhost:5000

3. **Start Frontend Development Server**
   ```bash
   cd frontend
   npm run dev
   ```
   Frontend will run on: http://localhost:5173

## API Endpoints

### Health Check
- **GET** `/api/health` - Check API status

### Bookings
- **POST** `/api/bookings` - Create a new booking
  ```json
  {
    "name": "John Doe",
    "phone": "1234567890",
    "testType": "Blood Test",
    "date": "2024-01-25"
  }
  ```

### Contact
- **POST** `/api/contact` - Submit contact form
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "1234567890",
    "message": "Your message"
  }
  ```

## Features Implemented

### Navigation Bar
- White background with subtle shadow on scroll
- Sticky navigation
- Responsive mobile menu
- CTA buttons: "Book a Test" and "Call Now"

### Hero Carousel
Six slides with different animations:

1. **Medical Diagnostics** - Zoom animation (Ken Burns effect)
2. **Ultrasound & Imaging** - Slide-in from left with pulse button
3. **Women's Health** - Fade-up with parallax background
4. **Laboratory Testing** - Stagger reveal animation
5. **Professional Healthcare** - Zoom animation
6. **Health Priority** - Fade-up animation

### Animations
- Smooth transitions between slides (5 seconds auto-play)
- Ken Burns zoom effect
- Slide-in animations (left, right, up)
- Fade transitions with parallax
- Stagger reveal for text elements
- Icon animations (bounce, float, pulse)
- Button glow effects on hover
- Card hover lift with image zoom
- Sequential item appearance
- Horizontal scroll reveal
- Scanning line overlay animation
- Intersection Observer for scroll-triggered animations
- Hover effects on all interactive elements

## Customization

### Adding Images
Replace the placeholder images in `HeroCarousel.css`:
```css
.slide-slide1 {
  background: url('path/to/your/image.jpg');
}
```

### Changing Colors
Update the primary color in both component CSS files:
```css
/* Current primary color: #00a087 (teal) */
```

## Browser Support
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contact Information
- **Phone**: +2349169970038
- **Address**: 85 Aker road, Off Iwore, Port Harcourt, Rivers State

## License
MIT

## Author
BOGU Diagnostics - Medical Diagnostic Center
