
import {
  BrainCircuit,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Upload,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#09090b] text-white flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 border-r border-zinc-800 p-5 flex-col">
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-violet-600 p-2 rounded-xl">
            <BrainCircuit size={22} />
          </div>
          <span className="text-xl font-semibold">
            DocTalk AI
          </span>
        </div>

        <button className="flex items-center gap-3 bg-violet-600 hover:bg-violet-500 rounded-lg p-3 text-sm font-medium">
          <Plus size={18} />
          New conversation
        </button>

        <nav className="mt-8 space-y-2 text-sm">
          <p className="text-zinc-500 mb-3 uppercase text-xs">
            Workspace
          </p>

          <a className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800">
            <FileText size={18} />
            Documents
          </a>

          <a className="flex items-center gap-3 p-3 rounded-lg text-zinc-400 hover:bg-zinc-800">
            <MessageSquare size={18} />
            Conversations
          </a>
        </nav>

        <div className="mt-auto">
          <button className="flex items-center gap-3 p-3 text-zinc-400 text-sm">
            <Settings size={18} />
            Settings
          </button>
        </div>
      </aside>

      {/* Main content */}
      <section className="flex-1 p-6 md:p-10">
        <header className="flex justify-between items-center mb-12">
          <div>
            <p className="text-sm text-zinc-400">
              Workspace / Documents
            </p>
            <h1 className="text-2xl font-semibold mt-2">
              Your documents
            </h1>
          </div>

          <button className="flex items-center gap-2 bg-white text-black px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-zinc-200">
            <Plus size={17} />
            Upload document
          </button>
        </header>

        {/* Welcome section */}
        <div className="max-w-3xl mx-auto mt-16">
          <div className="text-center mb-10">
            <div className="inline-flex p-4 rounded-2xl bg-violet-500/10 text-violet-400 mb-5">
              <Sparkles size={32} />
            </div>

            <h2 className="text-3xl font-semibold mb-3">
              Chat with your documents
            </h2>

            <p className="text-zinc-400 leading-relaxed">
              Upload your documents and let AI help you
              understand, explore and find information
              within them.
            </p>
          </div>

          {/* Upload area */}
          <div className="border border-dashed border-zinc-700 rounded-2xl p-10 text-center bg-zinc-900/50 hover:border-violet-500 transition-colors">
            <div className="inline-flex p-4 bg-zinc-800 rounded-xl mb-4">
              <Upload size={26} className="text-violet-400" />
            </div>

            <h3 className="font-medium mb-2">
              Upload your first document
            </h3>

            <p className="text-sm text-zinc-500 mb-5">
              PDF, DOCX or TXT files
            </p>

            <button className="bg-violet-600 hover:bg-violet-500 px-5 py-2.5 rounded-lg text-sm font-medium">
              Choose a file
            </button>
          </div>

          {/* Supported formats */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            {["PDF", "DOCX", "TXT"].map((format) => (
              <div
                key={format}
                className="border border-zinc-800 rounded-xl p-4 text-center"
              >
                <FileText
                  size={22}
                  className="mx-auto mb-2 text-zinc-500"
                />
                <span className="text-sm text-zinc-400">
                  {format}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <p className="text-xs text-zinc-600 flex items-center gap-2">
              <Search size={14} />
              Your documents will be searchable using AI
            </p>
          </div>
        </div>

        <footer className="mt-20 border-t border-zinc-800 pt-6 flex justify-between text-xs text-zinc-600">
          <span>DocTalk AI · Your personal knowledge assistant</span>
          <span className="flex items-center gap-1">
            Powered by AI <ArrowUpRight size={13} />
          </span>
        </footer>
      </section>
    </main>
  );
}
