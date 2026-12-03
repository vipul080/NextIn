import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Clinics from './pages/Clinics.jsx'
import ClinicPage from './pages/ClinicPage.jsx'
import TokenPage from './pages/TokenPage.jsx'
import FindToken from './pages/FindToken.jsx'
import StaffLogin from './pages/StaffLogin.jsx'
import StaffDashboard from './pages/StaffDashboard.jsx'
import NotFound from './pages/NotFound.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="clinics" element={<Clinics />} />
          <Route path="clinics/:clinicId" element={<ClinicPage />} />
          <Route path="token/:tokenId" element={<TokenPage />} />
          <Route path="find" element={<FindToken />} />
          <Route path="staff/login" element={<StaffLogin />} />
          <Route path="staff" element={<StaffDashboard />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
