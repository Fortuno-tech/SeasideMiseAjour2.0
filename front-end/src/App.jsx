import './App.css'
import {BrowserRouter, Routes, Route} from 'react-router-dom'
import Dashboard from './screens/Dashboard'
import Login from './screens/Login'
import Profile from './screens/Profile'
import ProtectedRoutes from './utils/ProtectedRoutes'
import NotFoundPage from './screens/NotFoundPage'
import EventDetails from './screens/EventDetails'
import Admin from './screens/Admin'
import VerifyEmail from './pages/VerifyEmail'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

function App() {

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route element={<Login/>} path='/login'/>
          <Route element={<VerifyEmail/>} path='/verify-email'/>
          <Route element={<Register/>} path='/register'/>
          <Route element={<ForgotPassword/>} path='/forgot-password'/>
          <Route element={<ResetPassword/>} path='/reset-password'/>
          <Route element={<ProtectedRoutes/>}>
            <Route element={<Dashboard/>} path='/'/>
            <Route element={<Dashboard/>} path='/dashboard'/>
            <Route element={<Profile/>} path='/profile'/>
            <Route element={<EventDetails/>} path='/event/:eventId'/>
            <Route element={<Admin/>} path='/admin' />
          </Route>
          <Route element={<NotFoundPage/>} path='*'/>
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App
