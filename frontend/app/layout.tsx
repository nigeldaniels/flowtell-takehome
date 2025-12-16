import './globals.css'

export const metadata = {
  title: 'Flowtell - AI Ticket Analysis',
  description: 'AI-powered support ticket analysis system',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

