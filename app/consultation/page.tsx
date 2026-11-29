import Header from '@/components/header'
import Footer from '@/components/footer'
import ConsultationModal from '@/components/ConsultationModal'

export default function ConsultationPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <ConsultationModal layout="page" />
      <Footer />
    </div>
  )
}
