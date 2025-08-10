// pages/_app.jsx
import '../styles/globals.css'
import { useEffect, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'

import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { supabase } from '../supabase'

const PUBLIC = ['/login', '/register'] // Routen ohne Login

export default function MyApp({ Component, pageProps }) {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let mounted = true

    // initiale Session
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      const u = data?.session?.user ?? null
      setUser(u)
      setReady(true)

      const isPublic = PUBLIC.includes(router.pathname)
      if (!u && !isPublic) router.replace('/login')
      if (u && isPublic) router.replace('/')
    })

    // auf Auth-Änderungen reagieren
    const { data: { subscription } = {} } =
      supabase.auth.onAuthStateChange((_evt, session) => {
        const u = session?.user ?? null
        setUser(u)
        const isPublic = PUBLIC.includes(router.pathname)
        if (!u && !isPublic) router.replace('/login')
        if (u && isPublic) router.replace('/')
      })

    return () => {
      mounted = false
      subscription?.unsubscribe?.()
    }
  }, [router.pathname])

  const isPublic = PUBLIC.includes(router.pathname)
  if (!ready && !isPublic) return null

  return (
    <>
      <Head>
        <title>QMAPP Dashboard</title>
        <meta name="description" content="QMAPP Management Dashboard" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.png" />
      </Head>

      {!isPublic && <Navbar user={user} />}

      <main className="container mx-auto px-4 py-6">
        <Component {...pageProps} user={user} />
      </main>

      {!isPublic && <Footer />}
    </>
  )
}
