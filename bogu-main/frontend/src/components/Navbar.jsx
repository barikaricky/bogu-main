import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoOnly from '../../image/logo/logo_only.jpg';
import './Navbar.css';

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const handleCallNow = () => {
    window.location.href = 'tel:+2349169970038';
  };

  const scrollToSection = (sectionId) => {
    if (location.pathname !== '/') {
      window.location.href = `/#${sectionId}`;
    } else {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <nav className={`navbar ${isScrolled ? 'navbar-scrolled' : ''}`}>
      <div className="navbar-container">
        {/* Logo */}
        <Link to="/" className="navbar-logo" aria-label="BOGU Diagnostics — Home">
          <img src={logoOnly} alt="BOGU Diagnostics" className="navbar-logo-img" />
          <span className="navbar-logo-text">BOGU DIAGNOSTICS</span>
        </Link>

        {/* Navigation Links */}
        <ul id="main-nav-menu" className={`navbar-menu ${isMobileMenuOpen ? 'active' : ''}`} role="menubar">
          <li><Link to="/" onClick={() => scrollToSection('home')}>Home</Link></li>
          <li><a href="#about" onClick={() => scrollToSection('about')}>About Us</a></li>
          <li><Link to="/services">Services</Link></li>
          <li><a href="#diagnostic" onClick={() => scrollToSection('diagnostic')}>Diagnostic</a></li>
          <li><a href="#ultrasound" onClick={() => scrollToSection('ultrasound')}>Ultrasound</a></li>
          <li><a href="#contact" onClick={() => scrollToSection('contact')}>Contact</a></li>
        </ul>

        {/* CTA Buttons */}
        <div className="navbar-cta">
          <Link to="/services" className="btn-book">View Services</Link>
          <button className="btn-call" onClick={handleCallNow}>Contact Us</button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          className={`mobile-menu-icon ${isMobileMenuOpen ? 'open' : ''}`}
          onClick={toggleMobileMenu}
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="main-nav-menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
