import type { Metadata } from 'next'
import '../index.css'

export const metadata: Metadata = {
    title: 'Storia Canvas',
    description: 'Infinite canvas application',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body>
                <div id="root">{children}</div>
            </body>
        </html>
    )
}
