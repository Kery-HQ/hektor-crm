import { SignIn } from '@clerk/nextjs'
import { CheckSquare, TrendingUp, Users, Zap } from 'lucide-react'

export default function LoginPage() {
  return (
    <div className="min-h-screen flex bg-white">
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-3 mb-16">
            <div className="w-9 h-9 rounded-lg bg-amber-500 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-white text-xl font-bold tracking-tight">Hektor CRM</span>
          </div>
          <h1 className="text-4xl font-bold text-white leading-tight mb-4">
            Close deals faster.<br />
            <span className="text-amber-400">Stay organized.</span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed">
            Manage contacts, track opportunities, and keep every follow-up moving — all in one workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {[
            { icon: Users, label: 'Contact Management', desc: 'Every lead and customer in one place' },
            { icon: TrendingUp, label: 'Deal Pipeline', desc: 'Move opportunities across stages' },
            { icon: CheckSquare, label: 'Task Tracking', desc: 'Never lose track of a follow-up' },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="flex items-center gap-4 p-4 rounded-lg bg-slate-800/60 border border-slate-700/50">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="text-white font-medium text-sm">{label}</p>
                <p className="text-slate-400 text-xs mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-10">
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-slate-900 text-lg font-bold">Hektor CRM</span>
          </div>
          <SignIn />
        </div>
      </main>
    </div>
  )
}
