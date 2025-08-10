'use client'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { supabase } from '../supabase'
import { LogOut, Menu } from 'lucide-react'
import { useState } from 'react'

const links = [
  { href: '/',           label: 'Dashboard' },
  { href: '/items',      label: 'Items' },
  { href: '/stock',      label: 'Stock' },
  { href: '/requests',   label: 'Requests' },
  { href: '/players',    label: 'Players' },
  { href: '/market',     label: 'Market' },
  { href: '/projects',   label: 'Projects' },
  { href: '/diplomacy',  label: 'Diplomacy' },
  { href: '/laws',       label: 'Laws' },
  { href: '/elections',  label: 'Elections' },
  { href: '/inventory',  label: 'Inventory' },
  { href: '/settings',   label: 'Settings' }
]

export default function Navbar({ user }){
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const active = (href) => router.pathname === href

  async function logout(){
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="navbar">
      <header className="container py-4 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 shadow-md" />
          <div>
            <div className="font-semibold leading-5">Civ Event QM</div>
            <div className="text-xs text-neutral-400 -mt-0.5">Quartermaster + Civ toolkit</div>
          </div>
        </Link>

        <nav className="hidden xl:flex flex-wrap gap-2 ml-4">
          {links.map(l=>(
            <Link key={l.href} href={l.href}
              className={`nav-pill ${active(l.href) ? 'nav-pill--active' : 'nav-pill--idle'}`}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden md:block text-sm text-neutral-400">{user?.email}</span>
          <button className="btn-ghost" title="Logout" onClick={logout}><LogOut size={18}/></button>
          <button className="xl:hidden btn-ghost" onClick={()=>setOpen(!open)}><Menu size={18}/></button>
        </div>
      </header>

      {open && (
        <div className="xl:hidden border-t border-neutral-900 bg-black/30 backdrop-blur">
          <div className="container py-3 grid sm:grid-cols-2 gap-2">
            {links.map(l=>(
              <Link key={l.href} href={l.href}
                onClick={()=>setOpen(false)}
                className={`nav-pill ${active(l.href) ? 'nav-pill--active' : 'nav-pill--idle'}`}>
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
