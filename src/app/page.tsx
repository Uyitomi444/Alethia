import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-[var(--background)] flex flex-col overflow-hidden">
      
      {/* Muted Premium Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[var(--color-brand-green)]/10 dark:bg-[var(--color-brand-green)]/5 rounded-full blur-[120px] pointer-events-none mix-blend-multiply dark:mix-blend-screen" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-[120px] pointer-events-none mix-blend-multiply dark:mix-blend-screen" />
      <div className="absolute top-[20%] right-[10%] w-[20%] h-[30%] bg-purple-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between p-6 sm:px-12 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded flex items-center justify-center bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
            <Image src="/logo.jpg" alt="Alethia Logo" width={40} height={40} className="object-cover mix-blend-multiply" />
          </div>
          <span className="font-bold tracking-tight text-xl text-foreground">Alethia</span>
        </div>
      </header>

      {/* Main Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col justify-center items-center text-center px-6 py-20 w-full max-w-5xl mx-auto">
        
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-white shadow-xl ring-1 ring-black/5 overflow-hidden mb-8 animate-fade-in-up">
          <Image src="/logo.jpg" alt="Alethia Logo" width={64} height={64} className="object-cover mix-blend-multiply" />
        </div>

        <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight text-foreground mb-8 leading-[1.1] animate-fade-in-up animation-delay-100">
          The Future of <br className="hidden sm:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-brand-green)] to-[var(--color-brand-green-light)]">
            Psychiatric Fitness
          </span>
        </h1>

        <p className="max-w-[700px] text-lg sm:text-xl text-gray-600 dark:text-gray-400 mb-12 font-medium leading-relaxed animate-fade-in-up animation-delay-200">
          Alethia provides a rigorous, AI-assisted platform for objective fitness-for-duty certification, securing the mental well-being of Nigeria's armed security sector.
        </p>

        {/* Portal Entry Points */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl animate-fade-in-up animation-delay-300">
          
          <Link
            href="/intake"
            className="group relative flex flex-col items-center justify-center p-6 rounded-2xl bg-white dark:bg-[#111] border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-green)]/50 transition-all duration-300 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[var(--color-brand-green)]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <h3 className="font-bold text-lg text-foreground mb-1 group-hover:text-[var(--color-brand-green)] transition-colors">Officer Intake Portal</h3>
            <span className="text-sm text-gray-500">Begin your confidential assessment</span>
          </Link>

          <Link
            href="/psychiatrist"
            className="group relative flex flex-col items-center justify-center p-6 rounded-2xl bg-[var(--color-brand-charcoal)] dark:bg-white text-white dark:text-black border border-transparent shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent dark:from-black/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <h3 className="font-bold text-lg mb-1">Psychiatrist Login</h3>
            <span className="text-sm text-gray-300 dark:text-gray-600">Access the clinical workspace</span>
          </Link>

          <Link
            href="/agency"
            className="group relative flex flex-col items-center justify-center p-6 rounded-2xl bg-white dark:bg-[#111] border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-gray-400 transition-all duration-300"
          >
            <h3 className="font-bold text-lg text-foreground mb-1 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">Agency Admin</h3>
            <span className="text-sm text-gray-500">Command-level reporting</span>
          </Link>

          <Link
            href="/officer"
            className="group relative flex flex-col items-center justify-center p-6 rounded-2xl bg-white dark:bg-[#111] border border-purple-200 dark:border-purple-900/30 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-purple-400 transition-all duration-300"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <h3 className="font-bold text-lg text-foreground mb-1 group-hover:text-purple-600 transition-colors">My Certificates</h3>
            <span className="text-sm text-gray-500">View your active status & appeals</span>
          </Link>

        </div>

        {/* EDITORIAL STAT-BAND (Section 2 & 5) */}
        <div className="w-full max-w-4xl mx-auto mt-20 mb-16 pt-12 border-t border-gray-200 dark:border-gray-800 flex flex-col md:flex-row justify-between items-center animate-fade-in-up animation-delay-300">
          <div className="flex flex-col text-center md:text-left mb-8 md:mb-0">
            <span className="text-5xl font-serif font-medium tracking-tight text-foreground">0</span>
            <span className="text-sm font-bold text-gray-500 uppercase tracking-widest mt-3">Agencies Onboarded</span>
          </div>
          <div className="hidden md:block w-px h-16 bg-gray-200 dark:bg-gray-800"></div>
          <div className="flex flex-col text-center md:text-left mb-8 md:mb-0">
            <span className="text-5xl font-serif font-medium tracking-tight text-foreground">0</span>
            <span className="text-sm font-bold text-gray-500 uppercase tracking-widest mt-3">Officers Cleared</span>
          </div>
          <div className="hidden md:block w-px h-16 bg-gray-200 dark:bg-gray-800"></div>
          <div className="flex flex-col text-center md:text-left">
            <span className="text-5xl font-serif font-medium tracking-tight text-foreground">Pending</span>
            <span className="text-sm font-bold text-gray-500 uppercase tracking-widest mt-3">Active Assessments</span>
          </div>
        </div>

        {/* NUMBERED STEP CARDS (Section 3) */}
        <div className="w-full max-w-6xl mt-24 mb-10 text-left animate-fade-in-up animation-delay-300">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-serif font-medium text-foreground mb-4">The Assessment Protocol</h2>
            <p className="text-gray-500 max-w-2xl mx-auto text-lg">A rigorous, secure five-step pipeline designed to protect both the officer and the public.</p>
          </div>
          
          <div className="flex flex-col lg:flex-row gap-4 overflow-x-auto pb-8 snap-x">
            
            {/* Step 1 */}
            <div className="snap-center shrink-0 w-[280px] h-[220px] p-8 bg-white dark:bg-[#111] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden flex flex-col justify-end group hover:shadow-md transition-shadow">
              <div className="absolute top-2 right-4 text-[120px] font-bold text-gray-50 dark:text-gray-900/50 leading-none select-none transition-transform group-hover:scale-110 duration-500">1</div>
              <div className="relative z-10">
                <h4 className="font-bold text-xl text-foreground mb-3">Intake</h4>
                <p className="text-sm text-gray-500 leading-relaxed">Officers complete a guided clinical self-report in a secure environment.</p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="snap-center shrink-0 w-[280px] h-[220px] p-8 bg-white dark:bg-[#111] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden flex flex-col justify-end group hover:shadow-md transition-shadow">
              <div className="absolute top-2 right-4 text-[120px] font-bold text-gray-50 dark:text-gray-900/50 leading-none select-none transition-transform group-hover:scale-110 duration-500">2</div>
              <div className="relative z-10">
                <h4 className="font-bold text-xl text-foreground mb-3">AI Scoring</h4>
                <p className="text-sm text-gray-500 leading-relaxed">Clinical AI maps raw responses to standardized psychological domains.</p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="snap-center shrink-0 w-[280px] h-[220px] p-8 bg-white dark:bg-[#111] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden flex flex-col justify-end group hover:shadow-md transition-shadow">
              <div className="absolute top-2 right-4 text-[120px] font-bold text-gray-50 dark:text-gray-900/50 leading-none select-none transition-transform group-hover:scale-110 duration-500">3</div>
              <div className="relative z-10">
                <h4 className="font-bold text-xl text-foreground mb-3">Tiering</h4>
                <p className="text-sm text-gray-500 leading-relaxed">Cases are automatically prioritized based on acute risk indicators.</p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="snap-center shrink-0 w-[280px] h-[220px] p-8 bg-white dark:bg-[#111] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden flex flex-col justify-end group hover:shadow-md transition-shadow">
              <div className="absolute top-2 right-4 text-[120px] font-bold text-gray-50 dark:text-gray-900/50 leading-none select-none transition-transform group-hover:scale-110 duration-500">4</div>
              <div className="relative z-10">
                <h4 className="font-bold text-xl text-foreground mb-3">Review</h4>
                <p className="text-sm text-gray-500 leading-relaxed">Senior psychiatrists evaluate the file and issue a final clinical judgment.</p>
              </div>
            </div>

            {/* Step 5 */}
            <div className="snap-center shrink-0 w-[280px] h-[220px] p-8 bg-white dark:bg-[#111] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden flex flex-col justify-end group hover:shadow-md transition-shadow">
              <div className="absolute top-2 right-4 text-[120px] font-bold text-gray-50 dark:text-gray-900/50 leading-none select-none transition-transform group-hover:scale-110 duration-500">5</div>
              <div className="relative z-10">
                <h4 className="font-bold text-xl text-foreground mb-3">Certified</h4>
                <p className="text-sm text-gray-500 leading-relaxed">Command receives an anonymized fitness status to inform deployment.</p>
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-8 text-center text-sm font-medium text-gray-400">
        <p>Alethia System v1.0.0 — Official Government Use Only</p>
      </footer>
    </div>
  );
}
