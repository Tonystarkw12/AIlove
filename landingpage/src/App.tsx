import { ParticleBackground } from './components/react-bits/ParticleBackground'
import { LiquidGlassDefs } from './components/LiquidGlass'
import { Navbar } from './components/sections/Navbar'
import { Hero } from './components/sections/Hero'
import { VideoSection } from './components/sections/VideoSection'
import { LobsterSimulator } from './components/sections/LobsterSimulator'
import { Features } from './components/sections/Features'
import { HowItWorks } from './components/sections/HowItWorks'
import { Testimonials } from './components/sections/Testimonials'
import { FAQ } from './components/sections/FAQ'
import { CTA } from './components/sections/CTA'
import { Footer } from './components/sections/Footer'

function App() {
  return (
    <div className="min-h-screen bg-[#060b14] text-slate-100 selection:bg-[#ff3366] selection:text-white relative">
      {/* Liquid glass lens filter defs */}
      <LiquidGlassDefs />

      {/* Dynamic React Bits Canvas Background */}
      <ParticleBackground />

      {/* Navigation */}
      <Navbar />

      {/* Main Content Sections */}
      <main className="relative z-10">
        <Hero />
        <VideoSection />
        <LobsterSimulator />
        <Features />
        <HowItWorks />
        <Testimonials />
        <FAQ />
        <CTA />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  )
}

export default App
