import { NavLink, Outlet } from 'react-router-dom'

export default function MainLayout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="brand">DevLens</span>
        <nav>
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/analyses">Analyses</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
