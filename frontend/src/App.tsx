import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CompilerPlayground } from './components/CompilerPlayground';
import { Login } from './components/Login';
import { Register } from './components/Register';
import { useAuthStore } from './store/authStore';
import './App.css';

function App() {
  const { token } = useAuthStore();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/"
          element={token ? <CompilerPlayground /> : <Navigate to="/login" />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;


