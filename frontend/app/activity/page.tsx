import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { LiveActivity } from '@/components/sections/LiveActivity'

export default function ActivityPage() {
  return (
    <div className="world-orange flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-8 sm:py-16">
        <LiveActivity />
      </main>
      <Footer />
    </div>
  )
}
