import ContactUs from '@/components/homepageUI/ContactUs';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'DONE TECH | Contact',
  description: 'Contactez DONE TECH par téléphone, adresse ou WhatsApp pour vos questions et demandes de réparation.',
}

const ContactPage = () => {
  return (
    <main>
      <ContactUs />
    </main>
  )
}

export default ContactPage;