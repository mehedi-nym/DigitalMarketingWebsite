'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import QuoteModal from '@/components/QuoteModal'
import { useState } from 'react'
import Link from 'next/link'

export default function Header() {
  const { theme, setTheme } = useTheme()

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  const [open, setOpen] = useState(false)


  return (
    <header className="fixed top-0 z-50 w-full border-b border-border/60 bg-background/85 shadow-sm shadow-black/[0.03] backdrop-blur-xl supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          

{/* Logo */}
<Link href="/" className="flex items-center gap-2">
  <div className="h-10 w-10 overflow-hidden rounded-lg">
    <img
      src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQnqVgO86GWBsUvXdtBzEXl3TjZCtbbJKEYrg&s"
      alt="CreativeFlow Logo"
      className="h-full w-full object-cover"
    />
  </div>
  <span className="text-xl font-bold text-foreground">
    CreativeFlow
  </span>
</Link>

          {/* Nav */}
          <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
            <a href="#services" className="group relative py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:rounded-full after:bg-accent after:transition-all after:duration-300 hover:after:w-full">
              Services
            </a>
            <a href="#portfolio" className="group relative py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:rounded-full after:bg-accent after:transition-all after:duration-300 hover:after:w-full">
              Portfolio
            </a>
            <a href="#contact" className="group relative py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:rounded-full after:bg-accent after:transition-all after:duration-300 hover:after:w-full">
              Contact
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            
            {/* Theme Toggle */}
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-full"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </Button>

            <Button
  className="bg-accent hover:bg-accent/90"
  onClick={() => setOpen(true)}
>
  Let's Talk
</Button>
<QuoteModal isOpen={open} onClose={() => setOpen(false)} />

          </div>
        </div>
      </div>
      
    </header>
    
  )
}


