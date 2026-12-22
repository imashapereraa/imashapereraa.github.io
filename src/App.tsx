import './App.css'

import LandingPage from './pages/Landing/Landing';
import Projects from './pages/Projects/Projects';
import BoidsGamePage from './pages/Projects/BoidsGame';
import BlogPostPage from './pages/Blog/BlogPostPage';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

function App() {

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/boids" element={<BoidsGamePage />} />
          <Route path="/blog" element={<Navigate to="/projects" replace />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App
