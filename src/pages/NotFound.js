import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { motion } from "framer-motion";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User tried accessing:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md rounded-[36px] bg-panel p-10 text-center shadow-card"
      >
        <p className="text-7xl font-semibold tracking-tight text-accent">404</p>
        <p className="mb-7 mt-3 text-base text-muted">This page doesn’t exist or has moved.</p>
        <Link to="/" className="inline-block rounded-full bg-pill px-7 py-3 text-sm font-semibold text-pillink">
          Back to home
        </Link>
      </motion.div>
    </div>
  );
};

export default NotFound;
