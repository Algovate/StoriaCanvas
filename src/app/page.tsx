'use client'

import dynamic from 'next/dynamic'
import '../App.css'

const InfiniteCanvas = dynamic(
    () => import('@/components/canvas/InfiniteCanvas').then(mod => mod.InfiniteCanvas),
    { ssr: false }
)

export default function Page() {
    return (
        <InfiniteCanvas />
    )
}
