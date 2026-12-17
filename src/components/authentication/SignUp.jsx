import React, { useState } from "react";
import { User, Phone, Mail, Lock } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import AuthShell, { AuthField } from "./AuthShell";

export default function SignUp() {
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.full_name,
            phone: form.phone,
          },
        },
      });

      if (error) throw error;

      alert("✅ Registration successful! Please verify your email.");
      navigate("/signin");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free to start. You get today's setup straight away."
      error={error}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/signin" className="font-semibold text-accent hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <AuthField icon={User} type="text" name="full_name" placeholder="Full name" autoComplete="name" value={form.full_name} onChange={handleChange} required />
        <AuthField icon={Phone} type="tel" name="phone" placeholder="Phone number" autoComplete="tel" value={form.phone} onChange={handleChange} required />
        <AuthField icon={Mail} type="email" name="email" placeholder="Email" autoComplete="email" value={form.email} onChange={handleChange} required />
        <AuthField icon={Lock} type="password" name="password" placeholder="Password" autoComplete="new-password" value={form.password} onChange={handleChange} required />
        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full rounded-full bg-pill py-3.5 text-sm font-semibold text-pillink transition-transform hover:scale-[1.02] disabled:opacity-60"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}
