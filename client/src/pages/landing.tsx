import { motion } from "framer-motion";
import Hero from "@/components/landing/hero";
import Features from "@/components/landing/features";
import Benefits from "@/components/landing/benefits";
import CTA from "@/components/landing/cta";

export default function Landing() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Hero />
      <Features />
      <Benefits />
      <CTA />
    </motion.div>
  );
}
