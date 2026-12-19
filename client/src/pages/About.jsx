import { Code2, Cpu, Database, GitBranch, ShieldAlert, User } from 'lucide-react';
import Layout from '../components/Layout.jsx';

export default function About() {
  return (
    <Layout
      title="About CloudPulse"
      subtitle="Interactive Cloud Dependency & Failure Impact Simulator."
    >
      <div className="space-y-5">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Problem Statement &amp; Solution</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Modern cloud architectures connect frontends, API gateways, authentication providers,
            payment services, caches, and databases. When a foundational dependency goes down,
            understanding the full cascading blast radius manually is error-prone. CloudPulse lets
            developers model service dependencies, visualize the topology interactively, simulate
            single-service failures, and inspect exact propagation paths persisted in MongoDB.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-slate-900">
              <GitBranch className="h-4 w-4 text-[#2563EB]" />
              <h2 className="text-base font-semibold">BFS Failure Algorithm</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Each directed edge <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">A → B</code>{' '}
              represents <strong>A depends on B</strong>. When B fails, the engine constructs a
              reverse adjacency list (<code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">B → [A, ...]</code>)
              and runs Breadth-First Search using an index-pointer queue, a visited set (safe
              against cycles and duplicates), and a parent map for shortest propagation paths.
            </p>
            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              <p>
                <strong>Core Traversal Time:</strong> O(V + E)
              </p>
              <p className="mt-1">
                <strong>Core Traversal Space:</strong> O(V + E)
              </p>
              <p className="mt-1 text-slate-500">
                Path reconstruction adds up to O(V²) worst-case overhead on deep chains; snapshot
                persistence requires O(V + E) storage.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-slate-900">
              <Code2 className="h-4 w-4 text-cyan-600" />
              <h2 className="text-base font-semibold">MERN Technology Stack</h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Database className="h-4 w-4 text-violet-600" />
                <span>
                  <strong>MongoDB &amp; Mongoose:</strong> Persistent models for services,
                  dependencies, and simulation snapshots.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-slate-700" />
                <span>
                  <strong>Node.js &amp; Express.js:</strong> MVC-inspired REST API with centralized
                  validation and error handling.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[#2563EB]" />
                <span>
                  <strong>React, Vite, Tailwind CSS &amp; React Flow:</strong> Interactive node
                  editor and responsive enterprise dashboard.
                </span>
              </li>
            </ul>
          </section>
        </div>

        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-6">
          <div className="flex items-center gap-2 text-amber-900">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <h2 className="text-base font-semibold">Limitations &amp; Scope</h2>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900/90">
            <li>
              This is a simulated static analysis tool, not a live cloud observability or telemetry
              platform.
            </li>
            <li>
              Designed as a single-user local MVP without authentication or RBAC; authentication
              must be added before deploying publicly for multiple users.
            </li>
            <li>
              Models hard binary dependency failure rather than partial degradation, retries, or
              circuit breakers.
            </li>
          </ul>
        </section>

        <section className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F172A] text-white">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Developer
              </p>
              <p className="text-sm font-semibold text-slate-900">Kotte Sirisha</p>
            </div>
          </div>
          <span className="text-xs text-slate-500">
            Frigga Cloud Software Developer Intern Assessment
          </span>
        </section>
      </div>
    </Layout>
  );
}
