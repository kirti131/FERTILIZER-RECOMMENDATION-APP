import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  // Function to handle signup button click
  const handleSignupClick = (e) => {
    e.preventDefault(); // Prevent form submission
    const modal = document.getElementById("my_modal_3");
    modal.close(); // Close the login modal
    navigate("/signup"); // Navigate to the signup page
  };

  // Function to handle login button click
  const handleLoginClick = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';
      const response = await fetch(`${apiUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to log in.');
      }

      localStorage.setItem('fertilizer_auth_token', data.token);
      localStorage.setItem('fertilizer_user', JSON.stringify(data.user));
      document.getElementById("my_modal_3")?.close();
      navigate('/');
      window.location.reload();
    } catch (loginError) {
      setError(loginError.message);
    }
  };

  return (
    <dialog id="my_modal_3" className="modal">
      <div className="modal-box w-full max-w-sm mx-auto p-6">
        
        {/* Close Button */}
        <form method="dialog">
          <button className="text-black btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
        </form>

        {/* Title */}
        <h3 className="font-bold text-black text-xl text-center mb-4">Login</h3>

        {/* Login Form */}
        <form className="flex flex-col gap-4">
          
          {/* Email */}
          <input
            type="email"
            placeholder="Email ID"
            className="input input-bordered w-full"
            value={formData.email}
            onChange={(event) => setFormData({ ...formData, email: event.target.value })}
            required
          />

          {/* Password */}
          <input
            type="password"
            placeholder="Password"
            className="input input-bordered w-full"
            value={formData.password}
            onChange={(event) => setFormData({ ...formData, password: event.target.value })}
            required
          />

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          {/* Login Button */}
          <button
            className="btn bg-pink-500 hover:bg-pink-600 text-white w-full"
            onClick={handleLoginClick} // Handle login click
          >
            Login
          </button>

          {/* Bottom text */}
          <div className="text-sm mt-2 text-left">
            <span className="text-black">Not registered? </span>
            {/* Signup Link */}
            <button
              className="text-blue-600 hover:underline"
              onClick={handleSignupClick} // Handle signup click
            >
              Signup
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

export default Login;










