// src/pages/Home.jsx
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Specialites from '../components/Specialites';
import Footer from '../components/Footer';

function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Specialites />
      </main>
      <Footer />
    </>
  );
}

export default Home;