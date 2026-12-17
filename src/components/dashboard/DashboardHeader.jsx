// src/components/dashboard/DashboardHeader.jsx
import React from "react";
import { motion } from "framer-motion";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const DashboardHeader = ({ name }) => {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="pt-2 sm:pt-4">
      <p className="text-sm font-medium text-muted">{today}</p>
      <h1 className="mt-1 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        {getGreeting()}
        {name ? `, ${name}` : ""}
      </h1>
      <p className="mt-2 text-sm text-muted">Here's how your trading week looks.</p>
    </motion.div>
  );
};

export default DashboardHeader;
