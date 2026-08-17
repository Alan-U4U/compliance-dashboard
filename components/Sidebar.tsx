"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Grid, Users, Award, Bell, BarChart2 } from "lucide-react"

export function Sidebar() {
  const pathname = usePathname()

  // Helper function to determine if a link is active
  const isActive = (path: string) => pathname === path

  return (
    <aside className="w-64 bg-[#0F2347] min-h-screen p-6 text-white flex flex-col shrink-0 font-sans">
      
      {/* Brand Header */}
      <div className="flex items-center gap-3 mb-10">
        <div className="bg-blue-500 p-2 rounded-lg">
          <Grid className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight">CertiTrack</h2>
          <p className="text-xs text-blue-300">Compliance Manager</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex flex-col gap-2">
        <Link 
          href="/" 
          className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
            isActive("/") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Grid className="h-5 w-5" /> Overview
        </Link>

        <Link 
          href="/workers" 
          className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
            isActive("/workers") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Users className="h-5 w-5" /> Workers
        </Link>

        <Link 
          href="/certifications" 
          className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
            isActive("/certifications") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Award className="h-5 w-5" /> Certifications
        </Link>

        <Link 
          href="/alerts" 
          className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
            isActive("/alerts") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Bell className="h-5 w-5" /> Alerts
        </Link>

        <Link 
          href="/reports" 
          className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
            isActive("/reports") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <BarChart2 className="h-5 w-5" /> Reports
        </Link>
      </nav>
    </aside>
  )
}