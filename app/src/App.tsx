import { BrowserRouter, Link, Route, Routes } from "react-router";

// TODO: pick an auth provider and send users without a session to its login flow.
export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen bg-white text-zinc-900 antialiased">
        <nav className="w-56 border-r border-zinc-200 p-4">
          <a href={import.meta.env.VITE_SITE_URL} className="block font-semibold">Houston</a>
          <ul className="mt-6 space-y-1 text-sm">
            <li><Link to="/" className="block rounded px-2 py-1 hover:bg-zinc-100">Home</Link></li>
            <li><Link to="/settings" className="block rounded px-2 py-1 hover:bg-zinc-100">Settings</Link></li>
          </ul>
        </nav>
        <main className="flex-1 p-8">
          <Routes>
            <Route index element={<Home />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

function Home() {
  return <h1 className="text-2xl font-semibold">Home</h1>;
}

function Settings() {
  return <h1 className="text-2xl font-semibold">Settings</h1>;
}

function NotFound() {
  return <h1 className="text-2xl font-semibold">Not found</h1>;
}
