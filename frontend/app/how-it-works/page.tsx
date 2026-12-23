import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { HowItWorks } from '@/components/sections/HowItWorks'

export default function HowItWorksPage() {
  return (
    <div className="world-orange flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HowItWorks />
      </main>
      <Footer />
    </div>
  )
}
