// src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Hero from './components/Hero';
import Specialites from './components/Specialites';
import About from './pages/About';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';

function Dashboard() {
  const session = JSON.parse(localStorage.getItem('session') || 'null');

  if (session?.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return <div style={{padding: '150px 20px', textAlign: 'center'}}><h1>Tableau de bord (En construction)</h1></div>;
}

function App() {
  return (
    <div>
      {/* La navbar s'affiche partout, mais on pourrait la cacher sur Login/Register */}
      <Navbar />
      
      <Routes>
        <Route path="/" element={<><Hero /><Specialites /></>} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
      
      <Footer />
    </div>
  );
}

export default App;