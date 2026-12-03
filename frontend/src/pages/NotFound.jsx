import { Link } from 'react-router'
import { LogoMark } from '../components/Logo.jsx'

export default function NotFound() {
  return (
    <section className="flex flex-col items-center px-4 py-32 text-center">
      <LogoMark className="h-16 w-16" />
      <h1 className="mt-6 text-3xl font-extrabold text-slate-900">This page isn't in the queue.</h1>
      <Link to="/" className="mt-6 font-semibold text-teal-700 hover:text-teal-800">Back to home</Link>
    </section>
  )
}
