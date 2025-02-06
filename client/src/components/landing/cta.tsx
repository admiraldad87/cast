import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function CTA() {
  return (
    <section className="bg-primary text-primary-foreground py-24">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto text-center"
        >
          <h2 className="text-4xl font-bold">Ready to Start Your Journey?</h2>
          <p className="mt-6 text-xl opacity-90">
            Join thousands of creators who are already growing their audience and earning with Creek
          </p>
          <div className="mt-10">
            <Link href="/signup">
              <Button
                size="lg"
                variant="secondary"
                className="text-lg px-8"
              >
                Get Started Now
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
